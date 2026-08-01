import psutil
import os

for conn in psutil.net_connections(kind='inet'):
    if conn.laddr.port == 4002:
        try:
            pid = conn.pid
            p = psutil.Process(pid)
            p.terminate()
            print(f"Killed process {pid} on port 4002")
        except Exception as e:
            print(f"Error killing process: {e}")
