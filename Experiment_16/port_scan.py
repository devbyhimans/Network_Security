#!/usr/bin/env python3
import sys
import socket
import os.path
import re

if len(sys.argv) != 4:
    sys.exit('Usage: port_scan.py host start_port end_port')

dst_host = sys.argv[1]
start_port = int(sys.argv[2])
end_port = int(sys.argv[3])

open_ports = []
print("Scanning", dst_host, "from port", start_port, "to", end_port)

for testport in range(start_port, end_port+1):
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.settimeout(0.1)
    try:
        sock.connect((dst_host, testport))
        open_ports.append(testport)
        print(testport, end=" ", flush=True)
    except:
        print(".", end="", flush=True)
    sock.close()

print("\n")

service_ports = {}
if os.path.exists("/etc/services"):
    with open("/etc/services") as IN:
        for line in IN:
            line = line.strip()
            if line == '' or re.match(r'^\s*#', line):
                continue
            entries = re.split(r'\s+', line)
            if len(entries) > 1:
                service_ports[entries[1]] = ' '.join(entries)

with open("openports.txt", 'w') as OUT:
    if not open_ports:
        print("No open ports found")
    else:
        print("Open ports:")
        for port in open_ports:
            found = False
            for portname in sorted(service_ports.keys()):
                if re.search(r'^' + str(port) + r'/', str(portname)):
                    print(port, ":", service_ports[portname])
                    found = True
            if not found:
                print(port)
            OUT.write(str(port) + "\n")

print("Results saved to openports.txt")
