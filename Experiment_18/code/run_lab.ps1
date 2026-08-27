Write-Host "Cleaning up old containers..."
docker stop attacker_node victim_node 2>$null
docker rm attacker_node victim_node 2>$null
docker network rm lab_net 2>$null

$ErrorActionPreference = "Stop"

Write-Host "Creating network..."
docker network create --subnet=10.0.0.0/24 lab_net

Write-Host "Starting victim_node..."
docker run -d --name victim_node --network lab_net --ip 10.0.0.8 --cap-add=NET_ADMIN ubuntu:latest sleep infinity

Write-Host "Starting attacker_node..."
docker run -d --name attacker_node --network lab_net --ip 10.0.0.3 ubuntu:latest sleep infinity

Write-Host "Installing dependencies on victim_node..."
docker exec victim_node bash -c "apt-get update -qq && apt-get install -y -qq iptables iputils-ping netcat-openbsd dos2unix"

Write-Host "Installing dependencies on attacker_node..."
docker exec attacker_node bash -c "apt-get update -qq && apt-get install -y -qq iputils-ping netcat-openbsd"

Write-Host "Copying myfirewall.sh to victim..."
docker cp myfirewall.sh victim_node:/root/
docker exec victim_node bash -c "dos2unix /root/myfirewall.sh && chmod +x /root/myfirewall.sh"

Write-Host "Running tests BEFORE firewall..."
"--- Tests BEFORE Firewall ---`n" | Out-File -FilePath firewall_results.txt -Encoding utf8
"1. Ping victim:`n" | Out-File -FilePath firewall_results.txt -Append -Encoding utf8
$ErrorActionPreference = "Continue"
docker exec attacker_node ping -c 2 10.0.0.8 2>&1 | Out-File -FilePath firewall_results.txt -Append -Encoding utf8

$ErrorActionPreference = "Stop"
Write-Host "Applying Firewall..."
docker exec victim_node bash -c "/root/myfirewall.sh"

Write-Host "Running tests AFTER firewall..."
"`n--- Tests AFTER Firewall ---`n" | Out-File -FilePath firewall_results.txt -Append -Encoding utf8

$ErrorActionPreference = "Continue"
"1. Ping victim (Should SUCCEED):`n" | Out-File -FilePath firewall_results.txt -Append -Encoding utf8
docker exec attacker_node ping -c 2 10.0.0.8 2>&1 | Out-File -FilePath firewall_results.txt -Append -Encoding utf8

"2. SSH Probe TCP 22 (Should SUCCEED / Connection refused by OS, not DROP):`n" | Out-File -FilePath firewall_results.txt -Append -Encoding utf8
docker exec attacker_node nc -vz 10.0.0.8 22 2>&1 | Out-File -FilePath firewall_results.txt -Append -Encoding utf8

"3. HTTP Probe TCP 80 (Should SUCCEED / Connection refused by OS):`n" | Out-File -FilePath firewall_results.txt -Append -Encoding utf8
docker exec attacker_node nc -vz 10.0.0.8 80 2>&1 | Out-File -FilePath firewall_results.txt -Append -Encoding utf8

"4. Telnet Probe TCP 23 (Should FAIL with ICMP host prohibited):`n" | Out-File -FilePath firewall_results.txt -Append -Encoding utf8
docker exec attacker_node nc -vz 10.0.0.8 23 2>&1 | Out-File -FilePath firewall_results.txt -Append -Encoding utf8

Write-Host "Cleanup..."
docker stop attacker_node victim_node 2>$null
docker rm attacker_node victim_node 2>$null
docker network rm lab_net 2>$null

Write-Host "Done! Results saved to firewall_results.txt"
