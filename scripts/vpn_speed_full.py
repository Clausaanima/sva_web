#!/usr/bin/env python3
"""Full VPN speed optimization on AmneziaWG server."""
from __future__ import annotations

import os
import sys

import paramiko

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

HOST, USER = "109.196.110.199", "root"
PW = os.environ.get("VPN_SSH_PASSWORD", "")
OUT_DIR = r"c:\webSva\vpn_clients"
CLIENT_COUNT = 15

REMOTE = r"""#!/bin/bash
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive

CONF=/etc/amnezia/amneziawg/awg0.conf
INIT=/root/awg/awgsetup_cfg.init
MANAGE=/root/awg/manage_amneziawg.sh
TS=$(date +%F-%H%M)

echo "=== Hardware ==="
nproc; free -h | head -2

echo "=== Backup ==="
cp -a "$CONF" "${CONF}.bak-${TS}"
cp -a "$INIT" "${INIT}.bak-${TS}"

echo "=== Server speed params ==="
sed -i 's/^MTU = .*/MTU = 1420/' "$CONF"
sed -i 's/^Jc = .*/Jc = 4/' "$CONF"
sed -i 's/^Jmin = .*/Jmin = 50/' "$CONF"
sed -i 's/^Jmax = .*/Jmax = 180/' "$CONF"
sed -i '/^I1 = /d' "$CONF"

sed -i 's/^export AWG_MTU=.*/export AWG_MTU=1420/' "$INIT"
sed -i "s/^export AWG_PRESET=.*/export AWG_PRESET='default'/" "$INIT"
sed -i 's/^export AWG_Jc=.*/export AWG_Jc=4/' "$INIT"
sed -i 's/^export AWG_Jmin=.*/export AWG_Jmin=50/' "$INIT"
sed -i 's/^export AWG_Jmax=.*/export AWG_Jmax=180/' "$INIT"
sed -i "/^export AWG_I1=/d" "$INIT"

echo "=== Sysctl (network throughput) ==="
cat > /etc/sysctl.d/99-vpn-speed.conf << 'SYSCTL'
net.core.default_qdisc = fq
net.ipv4.tcp_congestion_control = bbr
net.core.rmem_max = 16777216
net.core.wmem_max = 16777216
net.ipv4.tcp_rmem = 4096 87380 16777216
net.ipv4.tcp_wmem = 4096 65536 16777216
net.core.netdev_max_backlog = 5000
SYSCTL
sysctl -p /etc/sysctl.d/99-vpn-speed.conf 2>/dev/null || true

echo "=== Restart VPN ==="
awg-quick down awg0 2>/dev/null || true
awg-quick up awg0
systemctl enable awg-quick@awg0 2>/dev/null || true
systemctl is-active awg-quick@awg0

cd /root/awg

echo "=== Remove old shared keys (keep server) ==="
AWG_YES=1 bash "$MANAGE" --yes remove team my_phone my_laptop 2>/dev/null || true

echo "=== Create 15 individual clients ==="
names=""
for i in $(seq 1 15); do
  n=$(printf 'user%02d' "$i")
  names="$names $n"
done
AWG_YES=1 bash "$MANAGE" --yes add $names

echo "=== Regen all client files ==="
AWG_YES=1 bash "$MANAGE" --yes regen $names

echo "=== List ==="
bash "$MANAGE" list

echo "=== Server interface ==="
grep -E '^(MTU|Jc|Jmin|Jmax|ListenPort)' "$CONF"
awg show awg0 | head -20

echo "=== Sample user01 ==="
grep -E '^(MTU|Jc|Jmin|Jmax|AllowedIPs|Endpoint|DNS)' /root/awg/user01.conf

echo "DONE"
"""


def main() -> int:
    if not PW:
        print("Set VPN_SSH_PASSWORD env var", file=sys.stderr)
        return 1
    os.makedirs(OUT_DIR, exist_ok=True)
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    print("Connecting...")
    c.connect(HOST, username=USER, password=PW, timeout=30, allow_agent=False, look_for_keys=False)

    sftp = c.open_sftp()
    path = "/root/vpn_speed_full.sh"
    with sftp.file(path, "w") as f:
        f.write(REMOTE)
    sftp.chmod(path, 0o700)
    sftp.close()

    print("Running optimization (may take 1-2 min)...")
    _, stdout, stderr = c.exec_command(f"bash {path}", timeout=300)
    out = (stdout.read() + stderr.read()).decode("utf-8", errors="replace")
    print(out)

    if "DONE" not in out:
        print("WARN: script may not have finished cleanly")

    print("Downloading configs...")
    sftp = c.open_sftp()
    for i in range(1, CLIENT_COUNT + 1):
        name = f"user{i:02d}"
        for ext in (".conf", ".png"):
            remote = f"/root/awg/{name}{ext}"
            local = os.path.join(OUT_DIR, f"{name}{ext}")
            try:
                sftp.get(remote, local)
            except OSError as e:
                print(f"  missing {remote}: {e}")
    # README for user
    readme = os.path.join(OUT_DIR, "README.txt")
    with open(readme, "w", encoding="utf-8") as f:
        f.write(
            "VPN SVA — конфиги после оптимизации скорости\n"
            "==========================================\n"
            "Сервер: 109.196.110.199 (Минск)\n"
            "Каждому человеку — СВОЙ файл userNN.conf (не делить один конфиг).\n"
            "Приложение: AmneziaVPN — импорт .conf или QR из .png\n"
            "Split-tunnel: RU-сайты напрямую, Telegram/заблокированное — через VPN\n"
            "MTU 1420, preset default (быстрее mobile)\n"
        )
    sftp.close()
    c.close()

    n_conf = sum(1 for i in range(1, 16) if os.path.isfile(os.path.join(OUT_DIR, f"user{i:02d}.conf")))
    print(f"\nSaved {n_conf} configs to {OUT_DIR}")
    return 0 if n_conf >= 1 else 1


if __name__ == "__main__":
    raise SystemExit(main())
