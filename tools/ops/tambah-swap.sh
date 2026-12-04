#!/usr/bin/env bash
# Tambah swap 2 GiB (OPS-02). Jalankan DI SERVER sebagai root: bash tambah-swap.sh
set -euo pipefail
[ "$(id -u)" -eq 0 ] || { echo "Jalankan sebagai root"; exit 1; }
if swapon --show | grep -q .; then echo "Swap sudah ada:"; swapon --show; exit 0; fi
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
sysctl -w vm.swappiness=10
grep -q '^vm.swappiness' /etc/sysctl.conf || echo 'vm.swappiness=10' >> /etc/sysctl.conf
free -h
