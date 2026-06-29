import os
import paramiko

import os as _os

HOST, USER = "109.196.110.199", "root"
PW = _os.environ.get("VPN_SSH_PASSWORD", "")
OUT = r"c:\webSva\vpn_clients"

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect(HOST, username=USER, password=PW, timeout=20, allow_agent=False, look_for_keys=False)

def run(cmd):
    _, o, e = c.exec_command(cmd, timeout=120)
    return (o.read() + e.read()).decode("utf-8", errors="replace")

print(run("cd /root/awg && AWG_YES=1 bash manage_amneziawg.sh --yes add desktop 2>&1"))
print(run("cd /root/awg && AWG_YES=1 bash manage_amneziawg.sh --yes modify desktop AllowedIPs 0.0.0.0/0 2>&1"))
print(run("cd /root/awg && AWG_YES=1 bash manage_amneziawg.sh --yes regen desktop 2>&1"))
print(run("grep AllowedIPs /root/awg/desktop.conf"))

os.makedirs(OUT, exist_ok=True)
sftp = c.open_sftp()
for ext in (".conf", ".png"):
    sftp.get(f"/root/awg/desktop{ext}", os.path.join(OUT, f"desktop{ext}"))
sftp.close()
c.close()
print("OK: desktop.conf saved")
