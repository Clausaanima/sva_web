import paramiko

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect("109.196.110.199", username="root", password="ZlhxF3Qmnq", timeout=15, allow_agent=False, look_for_keys=False)
_, o, _ = c.exec_command(
    "curl -4 -s -o /dev/null -w 'tg:%{http_code}\\n' --connect-timeout 8 https://api.telegram.org; "
    "curl -4 -s -o /dev/null -w 'ya:%{http_code}\\n' --connect-timeout 8 https://ya.ru; "
    "echo '---'; awg show awg0 | head -35"
)
print(o.read().decode("utf-8", errors="replace"))
c.close()
