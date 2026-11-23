<?php
declare(strict_types=1);

// Database access via PDO. SQLite (one file, no setup) by default, MySQL optional.
// Keep SQL portable between both: no upserts, no driver-specific functions.

function db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    $cfg = config('db');
    if (!is_array($cfg)) {
        throw new RuntimeException('Konfiguration: Der Abschnitt "db" fehlt in lib/config.php.');
    }
    $required = ($cfg['driver'] ?? 'sqlite') === 'mysql' ? ['host', 'name', 'user', 'password'] : ['path'];
    foreach ($required as $key) {
        if (!isset($cfg[$key]) || !is_string($cfg[$key]) || ($key !== 'password' && $cfg[$key] === '')) {
            throw new RuntimeException("Konfiguration: db.$key fehlt oder ist ungültig in lib/config.php.");
        }
    }
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ];
    if (($cfg['driver'] ?? 'sqlite') === 'mysql') {
        $dsn = sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $cfg['host'], $cfg['name']);
        $pdo = new PDO($dsn, $cfg['user'], $cfg['password'], $options);
    } else {
        $options[PDO::ATTR_TIMEOUT] = 10;
        $pdo = new PDO('sqlite:' . $cfg['path'], null, null, $options);
        $pdo->exec('PRAGMA foreign_keys = ON');
    }
    ensure_schema($pdo);
    return $pdo;
}

function db_driver(): string
{
    return (config('db')['driver'] ?? 'sqlite') === 'mysql' ? 'mysql' : 'sqlite';
}

// Raise this whenever the schema changes below (new table, new column): databases with a lower
// version run the migration once and are then marked as current.
const SCHEMA_VERSION = 5;

function schema_version(PDO $pdo): int
{
    try {
        $value = $pdo->query("SELECT v FROM schema_meta WHERE k = 'version'")->fetchColumn();
        return $value === false ? 0 : (int) $value;
    } catch (PDOException $e) {
        return 0; // databases from before the version was tracked have no schema_meta table
    }
}

function ensure_schema(PDO $pdo): void
{
    if (schema_version($pdo) >= SCHEMA_VERSION) {
        return;
    }
    // Lock while migrating: the first requests after an update arrive in parallel, and a second
    // migration running at the same time would fail with "table already exists".
    $mysql = db_driver() === 'mysql';
    if ($mysql) {
        $pdo->query("SELECT GET_LOCK('hor_schema', 30)")->fetchAll();
    } else {
        $pdo->exec('BEGIN IMMEDIATE');
    }
    try {
        if (schema_version($pdo) < SCHEMA_VERSION) { // another request may have finished it meanwhile
            migrate_schema($pdo);
        }
        if (!$mysql) {
            $pdo->exec('COMMIT');
        }
    } catch (Throwable $e) {
        if (!$mysql) {
            try {
                $pdo->exec('ROLLBACK');
            } catch (PDOException $ignored) {
                // no transaction left to roll back
            }
        }
        throw $e;
    } finally {
        if ($mysql) {
            $pdo->query("SELECT RELEASE_LOCK('hor_schema')")->fetchAll();
        }
    }
}

function migrate_schema(PDO $pdo): void
{
    // Create every missing table (with its indexes) and add missing columns. Existing data
    // stays untouched, so a database from an older version simply gets the new parts.
    $mysql = db_driver() === 'mysql';
    $autoId = $mysql ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY';
    $suffix = $mysql ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';
    $tables = [
        'schema_meta' => ["CREATE TABLE schema_meta (
            k VARCHAR(20) NOT NULL PRIMARY KEY,
            v INT NOT NULL
        )$suffix"],
        'users' => ["CREATE TABLE users (
            id $autoId,
            email VARCHAR(254) NOT NULL UNIQUE,         -- the username (column name from when it was an e-mail address), stored lowercase
            password_hash VARCHAR(255) NOT NULL,
            is_admin INT NOT NULL DEFAULT 0,
            is_viewer INT NOT NULL DEFAULT 0,           -- read-only account without own data
            settings TEXT NULL,                         -- JSON, NULL = defaults
            created_at INT NOT NULL,
            locked_at INT NULL                          -- set = locked by an admin, cannot log in
        )$suffix"],
        'sessions' => ["CREATE TABLE sessions (
            token_hash CHAR(64) NOT NULL PRIMARY KEY,
            user_id INT NOT NULL,
            expires_at INT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )$suffix"],
        // one-time links: invitations (create an account) and password resets
        'tokens' => ["CREATE TABLE tokens (
            id $autoId,
            token_hash CHAR(64) NOT NULL UNIQUE,
            kind VARCHAR(10) NOT NULL,                  -- 'invite' or 'reset'
            email VARCHAR(254) NOT NULL,
            is_admin INT NOT NULL DEFAULT 0,
            is_viewer INT NOT NULL DEFAULT 0,
            expires_at INT NOT NULL
        )$suffix"],
        'entries' => ["CREATE TABLE entries (
            id VARCHAR(32) NOT NULL PRIMARY KEY,
            user_id INT NOT NULL,
            day CHAR(10) NOT NULL,                      -- YYYY-MM-DD
            start_time CHAR(5) NOT NULL,                -- HH:MM
            end_time CHAR(5) NOT NULL,
            break_minutes INT NOT NULL,
            location VARCHAR(16) NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )$suffix", 'CREATE INDEX entries_user_day ON entries (user_id, day)'],
        // planned location ('homeoffice' / 'buero') or day off ('frei')
        'plan' => ["CREATE TABLE plan (
            user_id INT NOT NULL,
            day CHAR(10) NOT NULL,
            status VARCHAR(16) NOT NULL,
            PRIMARY KEY (user_id, day),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )$suffix"],
        'login_failures' => ["CREATE TABLE login_failures (
            fail_key VARCHAR(300) NOT NULL,
            at INT NOT NULL
        )$suffix", 'CREATE INDEX login_failures_key ON login_failures (fail_key, at)'],
        // manual corrections of the flextime balance (e.g. carry-over from before using the app)
        'flex_adjustments' => ["CREATE TABLE flex_adjustments (
            id VARCHAR(32) NOT NULL PRIMARY KEY,
            user_id INT NOT NULL,
            day CHAR(10) NOT NULL,                      -- YYYY-MM-DD
            minutes INT NOT NULL,                       -- positive or negative
            note VARCHAR(200) NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )$suffix"],
        // which accounts a read-only account (users.is_viewer) may see
        'viewer_access' => ["CREATE TABLE viewer_access (
            viewer_id INT NOT NULL,
            owner_id INT NOT NULL,
            PRIMARY KEY (viewer_id, owner_id),
            FOREIGN KEY (viewer_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
        )$suffix"],
        // what admins did (no foreign keys: entries stay when accounts are deleted)
        'admin_log' => ["CREATE TABLE admin_log (
            id $autoId,
            at INT NOT NULL,
            admin_id INT NOT NULL,
            admin_email VARCHAR(254) NOT NULL,
            action VARCHAR(20) NOT NULL,                -- see ADMIN_ACTIONS in assets/app.js
            target_id INT NULL,
            target_email VARCHAR(254) NULL,
            details VARCHAR(500) NOT NULL
        )$suffix", 'CREATE INDEX admin_log_target ON admin_log (target_id)'],
        // suggestions and bug reports (no foreign key: they stay readable when the account is deleted)
        'feedback' => ["CREATE TABLE feedback (
            id $autoId,
            user_id INT NOT NULL,
            username VARCHAR(254) NOT NULL,             -- as of sending
            created_at INT NOT NULL,
            kind VARCHAR(10) NOT NULL,                  -- 'idea' or 'bug'
            message TEXT NOT NULL,
            page VARCHAR(20) NOT NULL,                  -- tab the report was written on
            agent VARCHAR(250) NOT NULL,                -- browser (User-Agent)
            status VARCHAR(10) NOT NULL,                -- 'new', 'read' or 'done'
            reply TEXT NULL,                            -- answer of an admin
            replied_at INT NULL,
            done_at INT NULL,                           -- set while status is 'done'
            notify INT NOT NULL DEFAULT 0               -- 1 = the sender has not yet seen the latest reply / 'done'
        )$suffix", 'CREATE INDEX feedback_status ON feedback (status)'],
    ];
    // columns added after the first release: [table, column, definition]
    $columns = [
        ['users', 'is_viewer', 'INT NOT NULL DEFAULT 0'],
        ['tokens', 'is_viewer', 'INT NOT NULL DEFAULT 0'],
        ['users', 'locked_at', 'INT NULL'],
        ['feedback', 'reply', 'TEXT NULL'],
        ['feedback', 'replied_at', 'INT NULL'],
        ['feedback', 'done_at', 'INT NULL'],
        ['feedback', 'notify', 'INT NOT NULL DEFAULT 0'],
    ];
    // indexes added after the first release: [name, table, columns]
    $indexes = [
        ['sessions_expires', 'sessions', 'expires_at'],   // clean-up of expired sessions at login
        ['sessions_user', 'sessions', 'user_id'],         // logging a user out everywhere, deleting users
        ['login_failures_at', 'login_failures', 'at'],    // clean-up of old failures
        ['flex_user', 'flex_adjustments', 'user_id, day'], // loading a user's data (SQLite makes no index for foreign keys)
        ['feedback_user', 'feedback', 'user_id, created_at'], // rate limit and "my feedback"
        ['viewer_access_owner', 'viewer_access', 'owner_id'], // who may see an account
        ['tokens_email', 'tokens', 'email, kind'],        // replacing and revoking links
    ];
    foreach ($tables as $table => $statements) {
        if (!table_exists($pdo, $table)) {
            foreach ($statements as $sql) {
                $pdo->exec($sql);
            }
        }
    }
    foreach ($columns as [$table, $column, $definition]) {
        if (!column_exists($pdo, $table, $column)) {
            $pdo->exec("ALTER TABLE $table ADD COLUMN $column $definition");
        }
    }
    foreach ($indexes as [$name, $table, $indexColumns]) {
        try {
            $pdo->exec("CREATE INDEX $name ON $table ($indexColumns)");
        } catch (PDOException $e) {
            // exists already (MySQL has no CREATE INDEX IF NOT EXISTS)
        }
    }
    $pdo->exec("DELETE FROM schema_meta WHERE k = 'version'");
    $pdo->exec("INSERT INTO schema_meta (k, v) VALUES ('version', " . SCHEMA_VERSION . ')');
}

function table_exists(PDO $pdo, string $table): bool
{
    try {
        $pdo->query("SELECT 1 FROM $table LIMIT 1");
        return true;
    } catch (PDOException $e) {
        return false;
    }
}

function column_exists(PDO $pdo, string $table, string $column): bool
{
    try {
        $pdo->query("SELECT $column FROM $table LIMIT 1");
        return true;
    } catch (PDOException $e) {
        return false;
    }
}

/**
 * Run $fn inside a transaction.
 * @return mixed
 */
function tx(callable $fn)
{
    $pdo = db();
    $pdo->beginTransaction();
    try {
        if (db_driver() === 'sqlite') {
            // Take the write lock now (a no-op UPDATE starts a write transaction), so that two parallel
            // requests run one after the other instead of both reading first and then clashing.
            $pdo->exec("UPDATE schema_meta SET v = v WHERE k = 'version'");
        }
        $result = $fn($pdo);
        $pdo->commit();
        return $result;
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            try {
                $pdo->rollBack();
            } catch (PDOException $ignored) {
                // keep the original error
            }
        }
        throw $e;
    }
}

/** @return array<string,mixed>|null */
function db_row(string $sql, array $params = []): ?array
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    return $row === false ? null : $row;
}

/** @return array<int,array<string,mixed>> */
function db_rows(string $sql, array $params = []): array
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->fetchAll();
}

function db_exec(string $sql, array $params = []): int
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt->rowCount();
}

/**
 * Insert many rows with multi-row INSERTs (far fewer round trips than one statement per row,
 * which matters over the network with MySQL). Chunked to stay below the bound-parameter limit.
 * @param string[] $columns
 * @param array<int,array<int,mixed>> $rows values in the order of $columns
 */
function db_insert_many(string $table, array $columns, array $rows): void
{
    $perRow = '(' . implode(', ', array_fill(0, count($columns), '?')) . ')';
    foreach (array_chunk($rows, max(1, intdiv(500, count($columns)))) as $chunk) {
        $sql = "INSERT INTO $table (" . implode(', ', $columns) . ') VALUES '
            . implode(', ', array_fill(0, count($chunk), $perRow));
        db_exec($sql, array_merge(...$chunk));
    }
}
