import asyncio
import os

import psycopg

from backend.access_control import Role, hash_password
from backend.database import get_database_url, initialize_database


async def create_test_staff(password: str) -> None:
    await initialize_database()
    accounts = [
        (
            f"test_{role}",
            f"Test {role.replace('_', ' ').title()}",
            role,
            hash_password(password),
        )
        for role in Role
    ]
    async with (
        await psycopg.AsyncConnection.connect(get_database_url()) as connection,
        connection.cursor() as cursor,
    ):
        await cursor.executemany(
            """
            INSERT INTO staff_users (username, full_name, role, password_hash)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT (username) DO UPDATE
            SET password_hash = EXCLUDED.password_hash, updated_at = now()
            """,
            accounts,
        )
    print(f"Set the password for {len(accounts)} test staff accounts.")


if __name__ == "__main__":
    password = os.environ.get("DEMO_STAFF_PASSWORD", "test")
    if password != "test" and not 12 <= len(password) <= 1024:
        raise SystemExit("Set DEMO_STAFF_PASSWORD to 'test' or a password of 12–1024 characters.")
    asyncio.run(create_test_staff(password))
