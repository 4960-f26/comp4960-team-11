import argparse
import asyncio
from getpass import getpass

import psycopg

from backend.access_control import Role, hash_password
from backend.database import get_database_url, initialize_database


async def create_staff(
    username: str, full_name: str, role: Role, password: str
) -> None:
    await initialize_database()
    async with await psycopg.AsyncConnection.connect(get_database_url()) as connection:
        await connection.execute(
            """
            INSERT INTO staff_users (username, full_name, role, password_hash)
            VALUES (%s, %s, %s, %s)
            """,
            (username, full_name, role, hash_password(password)),
        )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Create a CommunityCare staff account."
    )
    parser.add_argument("username")
    parser.add_argument("role", choices=list(Role))
    parser.add_argument("--full-name", required=True)
    args = parser.parse_args()
    username, full_name = args.username.strip(), args.full_name.strip()
    if not (1 <= len(username) <= 100 and 1 <= len(full_name) <= 150):
        parser.error("Provide a username of 1–100 and a full name of 1–150 characters.")
    password = getpass("Password: ")
    if not 12 <= len(password) <= 1024 or password != getpass("Confirm password: "):
        parser.error("Passwords must match and contain 12–1024 characters.")
    try:
        asyncio.run(create_staff(username, full_name, Role(args.role), password))
    except psycopg.errors.UniqueViolation:
        parser.error("That username already exists.")


if __name__ == "__main__":
    main()
