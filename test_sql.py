import sqlite3

def check_mathii():
    with sqlite3.connect('farmer.db') as conn:
        print("Checking mathii:")
        user = conn.execute("SELECT * FROM users WHERE username='mathii'").fetchall()
        print(user)

check_mathii()
