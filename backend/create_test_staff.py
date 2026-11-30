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
            ON CONFLICT (username) DO NOTHING
            """,
            accounts,
        )
        created = cursor.rowcount
    print(
        f"Created {created} test staff accounts. Skipped {len(accounts) - created} existing usernames."
    )


if __name__ == "__main__":
    password = os.environ.get("DEMO_STAFF_PASSWORD", "")
    if not 12 <= len(password) <= 1024:
        raise SystemExit("Set DEMO_STAFF_PASSWORD to a password of 12–1024 characters.")
    asyncio.run(create_test_staff(password))
