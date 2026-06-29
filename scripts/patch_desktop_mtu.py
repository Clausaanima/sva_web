import paramiko

c = paramiko.SSHClient()
c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
c.connect("109.196.110.199", username="root", password="ZlhxF3Qmnq", timeout=15, allow_agent=False, look_for_keys=False)
cmds = [
    "sed -i 's/^MTU = .*/MTU = 1280/' /etc/amnezia/amneziawg/awg0.conf",
    "sed -i 's/^export AWG_MTU=.*/export AWG_MTU=1280/' /root/awg/awgsetup_cfg.init",
    "cd /root/awg && AWG_YES=1 bash manage_amneziawg.sh --yes regen desktop",
    "grep MTU /root/awg/desktop.conf",
]
for cmd in cmds:
    _, o, e = c.exec_command(cmd, timeout=60)
    print(o.read().decode())
c.close()
