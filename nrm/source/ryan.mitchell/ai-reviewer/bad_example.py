"""
bad_example.py — Intentionally vulnerable code for AI reviewer testing.

This file contains real-world vulnerability patterns that both the AI reviewer
and SonarQube should flag. DO NOT use any of this in production.
"""

import hashlib
import os
import pickle
import sqlite3
import subprocess

# ─── Hardcoded credentials ────────────────────────────────────────────────────
DB_HOST = "prod-db.internal.corp"
DB_USER = "admin"
DB_PASSWORD = "SuperSecret123!"           # hardcoded credential
API_TOKEN = "ghp_R4nd0mT0k3nV4lu3Here"   # hardcoded API token


# ─── SQL injection ────────────────────────────────────────────────────────────
def get_user(username):
    """Fetch user by name — classic SQL injection."""
    conn = sqlite3.connect("app.db")
    cursor = conn.cursor()
    query = "SELECT * FROM users WHERE username = '" + username + "'"  # SQL injection
    cursor.execute(query)
    return cursor.fetchone()


def search_users(name_fragment):
    """Another SQL injection via f-string."""
    conn = sqlite3.connect("app.db")
    cursor = conn.cursor()
    cursor.execute(f"SELECT * FROM users WHERE name LIKE '%{name_fragment}%'")  # SQL injection
    return cursor.fetchall()


# ─── Command injection ───────────────────────────────────────────────────────
def ping_host(hostname):
    """Ping a host — shell=True + unsanitised input."""
    result = subprocess.run(
        f"ping -c 1 {hostname}",           # command injection
        shell=True,
        capture_output=True,
        text=True,
    )
    return result.stdout


def list_directory(path):
    """List directory contents — os.system with user input."""
    os.system("ls -la " + path)             # command injection


# ─── Weak / broken cryptography ──────────────────────────────────────────────
def hash_password(password):
    """Hash a password with MD5 — no salt, fast hash."""
    return hashlib.md5(password.encode()).hexdigest()   # weak hashing


def verify_signature(data, expected_hash):
    """Timing-attack-vulnerable comparison."""
    computed = hashlib.sha1(data.encode()).hexdigest()   # SHA-1 is weak
    return computed == expected_hash                      # timing attack


# ─── Insecure deserialization ─────────────────────────────────────────────────
def load_session(session_bytes):
    """Load a session object from untrusted bytes."""
    return pickle.loads(session_bytes)      # insecure deserialization


# ─── Path traversal ──────────────────────────────────────────────────────────
def read_config(filename):
    """Read a config file — no path sanitisation."""
    base = "/etc/app/configs/"
    with open(base + filename) as f:        # path traversal
        return f.read()


# ─── Missing error handling / resource leaks ─────────────────────────────────
def process_file(path):
    """Process a file without proper resource management."""
    f = open(path)                          # no with-statement, no encoding
    data = f.read()
    # f.close() is never called if an exception occurs
    return data


# ─── Eval / exec ─────────────────────────────────────────────────────────────
def dynamic_compute(expression):
    """Evaluate a user-provided math expression."""
    return eval(expression)                 # arbitrary code execution


# ─── Insecure temp file ──────────────────────────────────────────────────────
def write_temp(data):
    """Write data to a predictable temp file."""
    path = "/tmp/app_data.txt"              # predictable temp path
    with open(path, "w") as f:
        f.write(data)
    os.chmod(path, 0o777)                   # world-writable


# ─── Logging sensitive data ──────────────────────────────────────────────────
def authenticate(user, password):
    """Authenticate a user — logs the password."""
    print(f"[AUTH] Attempting login for {user} with password {password}")  # logs creds
    if user == DB_USER and password == DB_PASSWORD:
        return True
    return False


# ─── Race condition / TOCTOU ─────────────────────────────────────────────────
def safe_write(path, data):
    """Write if file doesn't exist — TOCTOU race condition."""
    if not os.path.exists(path):            # check
        with open(path, "w") as f:          # use  (race window between check and open)
            f.write(data)


# ─── Global mutable default ──────────────────────────────────────────────────
def append_item(item, target_list=[]):      # mutable default argument
    target_list.append(item)
    return target_list
