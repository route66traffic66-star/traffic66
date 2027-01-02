**English** | [中文](MANUAL.zh.md) | [हिन्दी](MANUAL.hi.md) | [Español](MANUAL.es.md) | [العربية](MANUAL.ar.md) | [Français](MANUAL.fr.md) | [বাংলা](MANUAL.bn.md) | [Português](MANUAL.pt.md) | [Bahasa Indonesia](MANUAL.id.md) | [اردو](MANUAL.ur.md) | [Русский](MANUAL.ru.md) | [Deutsch](MANUAL.de.md) | [日本語](MANUAL.ja.md) | [Tiếng Việt](MANUAL.vi.md) | [한국어](MANUAL.ko.md) | [繁體中文](MANUAL.zh-tw.md)

# traffic66 — NetFlow, sFlow and IPFIX collector and traffic analyzer

Flow analytics for sFlow, NetFlow and IPFIX in a single program: who uses
the bandwidth, where the traffic goes, and whether the numbers match the
devices' own interface counters, in a web UI and a terminal UI.

A self-hosted alternative to ntopng, ElastiFlow, pmacct with Grafana, or
the flow modules of PRTG and SolarWinds NTA, for network monitoring,
bandwidth monitoring, top talkers, DDoS and scan detection and pcap
analysis, without Elasticsearch, Kafka or a separate database.

- One executable for Windows, Linux; no database to install, works offline.
- Your traffic data stays on your own server: no telemetry, nothing is sent to us or to any cloud. traffic66 connects out only where you set it up (your DNS resolver, SNMP to your devices, your syslog or LDAP server) or when you click to update the geo database.
- sFlow v5, NetFlow v5/v9 and IPFIX on any UDP port, or local capture from an interface.
- Checks its numbers against interface counters (sFlow or SNMP) and says why they differ.
- Finds scans, password guessing, lateral movement, unusual uploads, floods and threat list traffic, also through sampling.
- `traffic66 capture.pcap` analyses packet captures with nothing to set up.
- 16 languages. Free for noncommercial use; a company may evaluate for less than 32 days, then needs a commercial licence ([licence](#licence)).

![Overview: open findings, bandwidth by application compared with the same time yesterday, top clients and services](images/overview.png)

<sub>All screenshots come from `traffic66 demo`, a simulated company network.</sub>

## Contents

1. [Quick start](#1-quick-start)
2. [Examples](#2-examples)
3. [Users and passwords](#3-users-and-passwords)
4. [Send flows from your devices](#4-send-flows-from-your-devices)
5. [Check that flows arrive](#5-check-that-flows-arrive)
6. [Interfaces and counters](#6-interfaces-and-counters)
7. [Names, countries/regions and threat lists](#7-names-countriesregions-and-threat-lists)
8. [Using the web UI](#8-using-the-web-ui)
9. [Offline pcap, terminal UI, local capture](#9-offline-pcap-terminal-ui-local-capture)
10. [Options and data](#10-options-and-data)
11. [Security and troubleshooting](#11-security-and-troubleshooting)
12. [Install, upgrade, reverse proxy, monitoring](#12-install-upgrade-reverse-proxy-monitoring)

## 1. Quick start

1. Download the archive for your system from [Releases](https://github.com/route66traffic66-star/traffic66/releases/latest): `traffic66-linux-amd64.tar.gz`, `traffic66-linux-arm64.tar.gz`, `traffic66-windows-amd64.zip`.
2. Unzip it and run the program:

```
tar xzf traffic66-linux-amd64.tar.gz
cd traffic66-linux-amd64
./traffic66
```

Windows: unzip `traffic66-windows-amd64.zip` and run `traffic66.exe`. Double-clicked, it runs behind an icon in the notification area: the browser opens on the web UI, the log goes to `traffic66.log` in the data directory, and **Exit** in the icon's menu stops it cleanly. Started from a terminal, it runs in that terminal and Ctrl+C stops it.



Then:

- Web UI: `http://<server IP>:8066`. It listens on all network interfaces.
- Sign in: user `admin`, password `traffic66`. The first sign-in makes you set a new password.
- Point your devices at the server IP: sFlow UDP 6343, NetFlow v5/v9 UDP 2055, IPFIX UDP 4739 (all interfaces; every port accepts every protocol).
- **Linux, optional:** no system change is needed to start. If `netstat -su` later shows growing receive-buffer errors under load, raising `net.core.rmem_max` can help; the command is in the Linux service example below.

## 2. Examples

### Command cheat sheet

| Task | Command |
|---|---|
| Collect sFlow 6343, NetFlow v5/v9 2055, IPFIX 4739 (default) | `./traffic66` |
| sFlow only, UDP 6343 | `./traffic66 -listen sflow=:6343` |
| NetFlow v5/v9 on 2055 and IPFIX on 4739 only | `./traffic66 -listen netflow=:2055,ipfix=:4739` |
| Other UDP ports | `./traffic66 -listen netflow=:9995,sflow=:6344` |
| Collectors on one IP address | `./traffic66 -listen sflow=10.0.0.5:6343,netflow=10.0.0.5:2055,ipfix=10.0.0.5:4739` |
| Web UI on a given IP and port | `./traffic66 -addr 10.0.0.5:8080` |
| Web UI on this machine only | `./traffic66 -addr 127.0.0.1:8066` |
| Web UI over HTTPS | on by default on a fresh installation; `./traffic66 -tls` forces it |
| Web UI over plain HTTP | `./traffic66 -http` |
| Data directory | `./traffic66 -data /var/lib/traffic66` |
| Keep 7 days of flow detail | `./traffic66 -retention-days 7` |
| Memory: 20% of RAM for the database | `./traffic66 -memory 0.20` |
| List network cards for local capture | `./traffic66 interfaces` |
| Capture this machine's NIC (Linux) | `sudo ./traffic66 -capture eth0 -listen ""` |
| Capture this machine's NIC (macOS) | `sudo ./traffic66 -capture en0 -listen ""` |
| Capture this machine's NIC (Windows, needs Npcap) | `.\traffic66.exe -capture Wi-Fi -listen ""` |
| Set or reset the admin password (add -data DIR if used) | `./traffic66 passwd` |
| Set a random admin password and print it | `./traffic66 passwd -generate` |
| Add a user or change her password | `./traffic66 passwd -user alice` |
| List users | `./traffic66 passwd -list` |
| Password for this run only (scripts, containers) | `TRAFFIC66_PASSWORD='S3cret-pass' ./traffic66` |
| Terminal UI on the traffic66 machine | `./traffic66 tui` |
| Terminal UI to a remote server | `TRAFFIC66_PASSWORD='S3cret-pass' ./traffic66 tui -server http://192.0.2.50:8066 -user admin` |
| Terminal UI language | `./traffic66 tui -lang ja` |
| Analyse a capture file | `./traffic66 capture.pcap` |
| Send test flows to a collector | `./traffic66 simulate -to 192.0.2.50` |
| Demo with simulated devices | `./traffic66 demo` |
| All options | `./traffic66 serve -h` |

Web UI language: menu foot (no flag). Not on this list: `traffic66 serve -h`.

### Device configuration

`192.0.2.50` is traffic66, `192.0.2.1` the device; timeouts and sampling rates: [section 4](#4-send-flows-from-your-devices).

```
! Cisco IOS-XE, NetFlow v9 (IPFIX: add "export-protocol ipfix" and use "transport udp 4739")
flow exporter T66
 destination 192.0.2.50
 transport udp 2055
 option sampler-table
flow monitor T66
 exporter T66
 record netflow ipv4 original-input
 cache timeout active 60
interface GigabitEthernet0/0/0
 ip flow monitor T66 input
```

```
# Huawei CloudEngine, sFlow
sflow agent ip 192.0.2.1
sflow collector 1 ip 192.0.2.50
interface 10GE1/0/1
 sflow sampling collector 1
 sflow sampling rate 4096
 sflow sampling inbound
 sflow counter collector 1
 sflow counter interval 30
```

```
# Huawei AR/NE, NetStream (NetFlow v9)
ip netstream export version 9
ip netstream export host 192.0.2.50 2055
ip netstream timeout active 1
interface GigabitEthernet0/0/1
 ip netstream inbound
 ip netstream sampler fix-packets 1000 inbound
```

```
# H3C Comware 7, sFlow
sflow agent ip 192.0.2.1
sflow collector 1 ip 192.0.2.50
interface Ten-GigabitEthernet1/0/1
 sflow sampling-rate 4096
 sflow flow collector 1
 sflow counter interval 30
 sflow counter collector 1
```

```
# Juniper EX/QFX, sFlow
set protocols sflow collector 192.0.2.50 udp-port 6343
set protocols sflow sample-rate ingress 4096
set protocols sflow interfaces ge-0/0/0

# Arista EOS, sFlow
sflow sample 4096
sflow destination 192.0.2.50
sflow run
```

```
# MikroTik RouterOS 7, NetFlow v9 (IPFIX: version=ipfix port=4739)
/ip traffic-flow set enabled=yes interfaces=all active-flow-timeout=1m
/ip traffic-flow target add dst-address=192.0.2.50 port=2055 version=9

# Linux host, softflowd
softflowd -i eth0 -n 192.0.2.50:2055 -v 9 -t maxlife=60
```

### Open the firewall

```
# 192.0.2.0/24 stands for the network of the exporting devices
for p in 6343 2055 4739; do sudo firewall-cmd --permanent --add-rich-rule="rule family=ipv4 source address=192.0.2.0/24 port port=$p protocol=udp accept"; done   # RHEL, Fedora
sudo firewall-cmd --permanent --add-port=8066/tcp && sudo firewall-cmd --reload
sudo ufw allow proto udp from 192.0.2.0/24 to any port 6343,2055,4739 && sudo ufw allow 8066/tcp        # Ubuntu, Debian
New-NetFirewallRule -DisplayName traffic66 -Direction Inbound -Protocol UDP -LocalPort 6343,2055,4739 -RemoteAddress 192.0.2.0/24 -Action Allow   # Windows
New-NetFirewallRule -DisplayName traffic66-web -Direction Inbound -Protocol TCP -LocalPort 8066 -Action Allow

# the ports were opened to everyone before: take that back
sudo firewall-cmd --permanent --remove-port={6343,2055,4739}/udp && sudo firewall-cmd --reload          # RHEL, Fedora
sudo ufw delete allow proto udp to any port 6343,2055,4739                                              # Ubuntu, Debian
Set-NetFirewallRule -DisplayName traffic66 -RemoteAddress 192.0.2.0/24                                  # Windows
```

Allow the collector ports only from the devices that export to this server. UDP source addresses can be forged, so whoever reaches these ports can send made-up traffic. A filter at the edge of your network that refuses your own addresses from outside keeps out the datagrams that carry a device's address.

**Allowed devices.** The collector can also refuse by itself. On the **Settings** page, under **Allowed devices**, an administrator lists the addresses and networks to read. While the list is empty every sender is read, so the first device needs no entry. **Choose devices** shows the addresses that have sent data since the start; those that are named in the inventory or keep sending are ticked. Look through them before you turn the list on, as forged addresses may be among them. From then on a datagram from any other address is dropped on arrival, and the page shows the refused senders, each with a button to allow it: that is how a device is added later. What counts is the address a datagram comes from, for sFlow too, not the agent address inside it; for devices behind a relay, list the relay. A forged datagram that carries a listed address is still read, so the list comes on top of the firewall and not in its place. It is kept in `allowed.txt` in the data directory, one address or network per line, and read at the start.

The collector keeps a bounded amount of state. Across all NetFlow and IPFIX exporters together it holds at most 100 000 templates, 1 048 576 template fields and 32 MB of data sets waiting for their template, and at most 250 000 records waiting for a sampling rate; one exporter session holds at most 512 templates, and one source address may open at most 256 observation domains. The table takes 10 000 exporters (sFlow agents: 10 000, at most 1 024 from one source address). When it is full, an exporter that has delivered no record gives its place to a new one, and so does one silent for more than 10 minutes. Exporters that deliver records keep their place.

### Web UI on this machine only, reached over SSH

```
./traffic66 -addr 127.0.0.1:8066                 # on the server
ssh -L 8066:127.0.0.1:8066 user@192.0.2.50        # on your PC, then open http://127.0.0.1:8066
```

### Run as a service: Linux (systemd)

```
sudo mkdir -p /opt/traffic66 && curl -fsSL https://github.com/route66traffic66-star/traffic66/releases/latest/download/traffic66-linux-amd64.tar.gz | sudo tar xz -C /opt/traffic66 --strip-components=1
sudo useradd --system --no-create-home --shell /usr/sbin/nologin traffic66
sudo install -d -o traffic66 -g traffic66 /var/lib/traffic66
sudo -u traffic66 /opt/traffic66/traffic66 passwd -data /var/lib/traffic66
```

`/etc/systemd/system/traffic66.service`:

```
[Unit]
Description=traffic66 flow analytics
After=network-online.target

[Service]
User=traffic66
ExecStart=/opt/traffic66/traffic66 -data /var/lib/traffic66
Restart=on-failure
MemoryMax=8G
#AmbientCapabilities=CAP_NET_RAW CAP_NET_ADMIN   # only for local capture

[Install]
WantedBy=multi-user.target
```

The receive-buffer suggestion from [Quick start](#1-quick-start) applies here too — without it the kernel may drop flow datagrams under load:

```
echo 'net.core.rmem_max=16777216' | sudo tee /etc/sysctl.d/90-traffic66.conf && sudo sysctl --system
sysctl net.core.rmem_max   # should print 16777216
sudo systemctl daemon-reload && sudo systemctl enable --now traffic66
journalctl -u traffic66 -f
```

### Run as a service: Windows

```
New-Service -Name traffic66 -DisplayName traffic66 -StartupType Automatic `
  -BinaryPathName '"C:\traffic66\traffic66.exe" -data C:\traffic66\traffic66-data'
sc.exe failure traffic66 reset= 86400 actions= restart/60000/restart/60000/restart/60000
Start-Service traffic66
```

traffic66 runs as a Windows service: `Stop-Service traffic66`, and Windows shutting down, stop it cleanly, and the log goes to `traffic66.log` in the data directory. An installation set up earlier as a scheduled task keeps working, but stopping the task ends the program at once; to change over, `Unregister-ScheduledTask -TaskName traffic66` and run the lines above.

### Run as a service: macOS

Unpack to `/usr/local/traffic66`, remove the quarantine flag, run `traffic66 passwd -data "/Library/Application Support/traffic66"`, and start it from a LaunchDaemon whose `ProgramArguments` are the program, `-data` and that directory, with `RunAtLoad` and `KeepAlive`.

## 3. Users and passwords

A new installation signs in as `admin` / `traffic66`, and the first sign-in
asks for a new password before anything else is shown (the demo keeps
`traffic66`). Afterwards **Account**, at the foot of the menu, changes your
password; the administrator (`admin`) also adds and deletes users and
resets their passwords there. People can also sign in with their LDAP /
Active Directory account ([below](#signing-in-with-ldap--active-directory)).

Users are kept as salted hashes in `password` in the data directory. The
same can be done on the traffic66 machine with one command (add `-data …`
when traffic66 runs with it):

| To | Command |
|---|---|
| Change the password of `admin` | `traffic66 passwd` |
| Add `alice` or change her password | `traffic66 passwd -user alice` |
| Delete `alice` | `traffic66 passwd -user alice -delete` |
| List users | `traffic66 passwd -list` |

Changes apply at once. Apart from managing users, all users have the same
rights. For scripts and containers, `TRAFFIC66_PASSWORD=…` (or `-password`) accepts only `-user`
with that password for that run; the accounts in the password file are left
alone but not used, and users and passwords cannot be changed from the web
UI or `/api/users` (they answer `409 accounts_fixed`). Five wrong passwords in a minute block the
address for a minute.

The `-password` option does the same for one run, but it is deprecated: a password on the command line is visible in the process list, so use `TRAFFIC66_PASSWORD` or the password file instead. The same goes for `traffic66 tui -password`.

### Signing in with LDAP / Active Directory

Installations with an Enterprise or MSP licence can let people sign in with their directory account. Set it up in
**Settings → Third-party authentication** as `admin`, or on the command
line:

```
# Active Directory
TRAFFIC66_LDAP_PASSWORD='…' traffic66 serve \
  -ldap ldaps://dc1.corp.example \
  -ldap-bind-dn "CN=svc-traffic66,OU=Service,DC=corp,DC=example" \
  -ldap-base "DC=corp,DC=example" \
  -ldap-group "CN=NetOps,OU=Groups,DC=corp,DC=example" \
  -ldap-admin-group "CN=NetOps-Admins,OU=Groups,DC=corp,DC=example"

# OpenLDAP: the same with -ldap-preset openldap
```

| Flag | |
|---|---|
| `-ldap` | `ldaps://host` (port 636), or `ldap://host` (389), which is upgraded with StartTLS |
| `-ldap-bind-dn` | a service account that may read people and groups; its password from `-ldap-bind-password-file`, `-ldap-bind-password-cmd` or `TRAFFIC66_LDAP_PASSWORD` |
| `-ldap-base` | where people are searched for |
| `-ldap-group` | members may sign in; empty lets in everyone the user filter finds |
| `-ldap-admin-group` | members sign in as administrators |
| `-ldap-preset` | `ad` (default) or `openldap`: the filters below |
| `-ldap-user-filter`, `-ldap-group-filter`, `-ldap-name-attr` | to change the preset's filters |
| `-ldap-ca` | a PEM certificate authority for the directory's certificate, when the system's does not cover it |
| `-ldap-insecure` | allow `ldap://` without StartTLS; passwords then cross the network unencrypted |

Settings saved on the page are kept in `ldap.json` in the data directory
(readable only by traffic66's user, since it holds the service account's
password) and win over the flags from then on. **Test** on the page runs a
sign-in step by step (connect, service account, find the user, password,
groups) and shows where it stops, before anything is saved.

How a sign-in goes: the service account finds the one entry matching the
name typed (`sAMAccountName` or `userPrincipalName` on AD, `uid` on
OpenLDAP; disabled AD accounts are not found), traffic66 checks the
password by binding as that entry, then looks the person up in the groups.
AD groups count however deeply nested. A name found twice, an empty
password, and a person in neither group are refused.

- A name that is also a local account always means the local one; the
  directory is not asked. `admin` stays local, and is how you get in when
  the directory is down.
- Directory users sign in with the name the directory has for them, so
  `Alice` and `alice@corp.example` are the same person.
- Someone disabled or taken out of the group loses their session within
  five minutes. If the directory cannot be reached, sessions carry on and
  new sign-ins are told so.
- Directory administrators may change the installation, but not the local
  accounts or the directory settings: those stay with the local `admin`.
- If the licence ends, directory sign-in stops; local accounts and
  everything else keep working.
- The forms of sign-in a program uses (API tokens, which need a licence, and Basic auth) are for local
  accounts.

## 4. Send flows from your devices

`192.0.2.50` is traffic66, `192.0.2.1` the device. Set the active timeout to
60 seconds, let NetFlow/IPFIX devices export their sampler options, and
sample **every interface inbound** (or only the edge interfaces): each
packet then counts once. sFlow rates: about 1:1000 for 1 Gb/s, 1:4096 for
10 Gb/s, 1:8192 for 40/100 Gb/s.

Configuration for Cisco, Huawei, H3C, Juniper, Arista, MikroTik and softflowd: [Examples → Device configuration](#device-configuration).

## 5. Check that flows arrive

**Settings** lists every device that sends anything within seconds: protocol,
sampling rate, loss, the interfaces it samples, and what to fix when the
status is not green. sFlow loss is split into loss on the way (raise
`net.core.rmem_max` if `netstat -su` shows buffer errors) and samples the
device itself dropped.

Right after start, a short wait is normal: the charts trail by about a minute, NetFlow v9/IPFIX data waits for the device's template, and records from a device that has not sent its sampling rate are held up to 5 minutes (`-sampling-wait`), then counted as 1:1 and flagged here.

![Settings: each device with protocol, sampling, loss and what to fix](images/sources.png)

A device missing? Run `sudo tcpdump -ni any udp port 6343 or udp port 2055
or udp port 4739`: nothing there means routing, a firewall or the device
configuration; packets there but nothing in **Settings** means the local
firewall or `-listen`. `traffic66 simulate -to 192.0.2.50` from another
machine tests the path with simulated devices.

### NetFlow v5 devices that report every flow twice

A device set to export what enters and what leaves (`ip flow ingress` and
`ip flow egress`, or both on every interface) reports each flow twice, and
NetFlow v5 has no field that says which report is which: added up, the
traffic is double. traffic66 recognises such a device by itself, from flows
that arrive twice with the same packets, bytes and times, and counts each
flow once; nothing has to be set. With sampling the two reports are samples of
their own, and the traffic is the mean of the two. A device that goes over to
exporting one direction is counted as before from then on. The device's line in **Settings** then
names the interfaces whose flows come twice (Enterprise, MSP), so that you can
turn one direction off and halve what the device exports. NetFlow v9 and IPFIX
say the direction, and are counted by it.

## 6. Interfaces and counters

Flow numbers are estimates (samples × sampling rate). **Interface check**
compares them with the device's interface counters (sFlow counters, or SNMP
via an `snmp` line in the inventory) and says why they differ: interfaces not
sampled, the same traffic sampled twice, loss on the way, or an unknown
sampling rate. Each interface has a bits/s and a packets/s chart, ingress
green and egress blue, counters dashed.

**SNMP.** sFlow devices send their counters along. NetFlow and IPFIX devices do not: for those the page shows **Read the counters over SNMP** (administrators, any licence). Enter the community or the SNMPv3 user, and the comparison starts after a few minutes. In the SNMP line under **Settings**, a click on a device changes or deletes it.

On each row, **✎** sets a name and a short tag (such as *uplink*) and
**☆** makes it the default interface (★), which the pages open on.

A device that samples only some interfaces also shows the other ends of
those flows. These **peer interfaces** are listed last in small grey type:
they only hold the traffic through the sampled interface. The sampled
interface is known from the sFlow data source or the flowDirection field
(IPFIX 61); without it, an interface on 90% of a device's traffic.

![Interface check: traffic of every interface, and the flow estimate next to the device counter](images/interfaces.png)

traffic66 already uses the rate the device applied, waits for unknown
rates, makes up for export loss, spreads long flows over their minutes and
adds 18 bytes per packet of Ethernet overhead to NetFlow/IPFIX
(`-l2-overhead`).

## 7. Names, countries/regions and threat lists

Click any address and choose **Name it…**, or use **Inventory**.
Names are kept in `inventory.txt` in the data directory:

```
net    10.10.0.0/16    Office LAN                  # your networks
net    203.0.113.0/24  Public servers country=JP    # country: lines on the world map
device 192.0.2.1       Core router
device 192.0.2.9       Branch firewall unsampled    # exports every packet
iface  192.0.2.1 3     ISP uplink speed=1000000000 tag=uplink default
host   10.10.3.27      Finance PC
snmp   192.0.2.1       public                       # read counters over SNMPv2c
snmp   192.0.2.2       v3:monitor:sha256:signpass:aes:hidepass   # over SNMPv3 (with any licence)
snmp   192.0.2.9       s3cret  10.99.0.9:161        # other management address
product Shop vip=203.0.113.10,203.0.113.11  # billed together (usage: Enterprise, MSP; customer billing: MSP)
product Acme vip=198.51.100.0/23  # a customer with whole networks, up to 4,096 addresses
```

Private ranges are always yours. Changes apply on **Save**, no restart.

**The inventory page** (Enterprise, MSP) is the ledger of what you run, with a
tab each for devices, interfaces and circuits, networks, addresses and product
lines. Every row stands beside what the flows say about it: traffic, when it
was last seen, how many addresses of a network are in use, and the 95th
percentile of an interface over 30 days against its speed or committed rate.
Each is marked as having traffic, having none, **not registered** (it sends
traffic and nobody wrote it down; devices and interfaces can be registered all
at once), or having **unexpected traffic** (it is marked planned, spare or
retired). Networks and addresses are compared with the last 7 days, devices and
interfaces with the last day.

A row opens to edit it. Beside the name it can hold where the device stands
(site, room, rack, rack unit and height), vendor, model and serial number, the
carrier, circuit ID and committed rate of an interface, a VLAN, an owner, a
status and a note. **Rack** draws the devices in their racks. A device's SNMP
community is entered with the device and never shown again. **Export** writes a
tab as CSV and **Import** reads one back: it first shows what would be added,
changed or refused, and then does all of it or nothing. **Changes** lists who
changed what and when, and each row has its own history. When two people edit
the same row, the second is told instead of overwriting the first.

All of it is kept in `inventory.txt` as attributes on the same lines
(`device 192.0.2.1 Core router site=HQ rack=A03 u=38 serial=X-1`); a space in a
value is written as `_`, an underscore as `%5F`, and a remark follows a `#`
that stands alone. The history is kept beside it in `inventory.txt.history`.

Countries/Regions and networks (AS) work out of the box with DB-IP's free Lite
databases ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), "IP
Geolocation by DB-IP", [db-ip.com](https://db-ip.com)); **Settings** updates
them, or takes MaxMind GeoLite2, IPinfo Lite or IPtoASN files instead. Map
outlines: [Natural Earth](https://www.naturalearthdata.com).

![Geo & networks: remote traffic by country/region on a world map](images/geo.png)

Threat lists are uploaded in **Settings → Intelligence sources**: a file or a paste with one address, network or AS number (`AS64500`) per line, or a CSV export, of which the first address in each line is taken. A list applies at once to flows that arrive after it, and can carry a note and an expiry date, after which it stops matching. traffic66 never downloads a list. **Trusted addresses** on the same page are never matched, such as your own scanners or DNS servers. A file placed in `<data>/threats/<name>.txt` is read at start-up as well. Matches appear on **Threat intel**, with the remote side's country/region and network (AS). **Retro search** runs a list over the flow records of the last 30 days, so contacts from before the upload are found as well (Enterprise, MSP).

![Threat intel: an internal host sending data to an address on a threat list](images/threats.png)

## 8. Using the web UI

Every value on every page can be clicked: **Show only this** / **Exclude
this** (filters apply to every page), **Show its flow records**, **Show
details** (a page about one host or service), **Name it…**, **Look it up
online**, **Copy**.

| Page | What it shows |
|---|---|
| Overview | Current bandwidth, traffic in the range, active internal and remote hosts, and how well flows match the device counters; bandwidth by application (total, inbound or outbound) against yesterday or last week; traffic direction and protocols; top clients and services; findings; collection status |
| TOP | The top 66 conversations, sortable by any column, or grouped by application, network, segment, device, encapsulation, VLAN; the top 33 talkers |
| Traffic details | Ring charts: servers and their clients (or the other way round), and services |
| Flow paths | Host → application → country/region, or client → service → server, or by network |
| Interface check | Every interface over time against its counters; names, tags, the default |
| Flow records | The individual flows, live every 5 seconds or for any time range |
| Tunnels | What runs inside tunnels ([below](#tunnels)); Enterprise and MSP licences |
| Findings, Threat intel | What needs attention ([below](#findings)); traffic with listed addresses |
| Geo & networks | A world map by country/region, networks (AS) over time |
| Integrations | Findings sent to a syslog collector ([below](#sending-findings-to-a-collector)) and links for other platforms, traffic limits, alerts, the scheduled report (Enterprise, MSP); read-only customer accounts (MSP) |
| Inventory | Devices, interfaces and circuits, networks, addresses and product lines beside their traffic; racks, import and export, history of changes |
| Settings | Tabs: **Settings** (devices, sampling, loss, SNMP, databases), **Account**, **Registration & purchase** (installation number, licence, logo) |
| Offline pcap analysis, Data cleanup | Capture files ([below](#9-offline-pcap-terminal-ui-local-capture)); deleting old data |

The menu is grouped by purpose; pages your licence does not open have a lock and stand last. A click on a group's name folds it, **Collapse all** folds every group, and the star beside a page puts it under **Favourites** at the top, which always stays open. The browser remembers this for each user. On a phone the menu has Overview, TOP, Traffic details, Threat intel and Findings; everything else is for a computer.

Above the pages: **Interface** (all, or one sampled interface; the traffic
pages then show only traffic through it), the time range (15 or 30 minutes, 1,
6, 12 or 24 hours, 7 or 30 days, or custom; the buttons read 15M, 30M, 1H, 6H,
12H, 1D, 1W, 30D: M minutes, H hours, D days, W weeks), an automatic refresh
(every 20 to 60 seconds, by range) and **Copy link** for the exact
view. The language and the colour theme (Light, Black, Teal, Orange, Midnight;
the button switches to the next) are at the top of the menu, under the logo,
with the version and registration status. Charts end where the data is
complete: with NetFlow/IPFIX as late as the devices export (at most 2
minutes). Ranges over 6 hours start on a whole hour; one interface over 7 or
30 days reads the flow detail, so it is slower and reaches back as far as
detail is kept.

![TOP: the top 66 conversations, sorted by any column](images/topn.png)

![Traffic details: servers with their clients, and services with their servers, as ring charts](images/traffic.png)

![Details of one host: the findings about it, its traffic, who it talks to, services, countries/regions and latest flows](images/detail.png)

![Flow paths: which host uses which application towards which country/region](images/paths.png)

![Overview in Chinese](images/overview-zh.png)

### Tunnels

A tunnel hides who is talking: from outside, a whole site or a whole virtual
network is one conversation between two addresses. Where the device sends
sampled packet headers (sFlow) or traffic66 captures locally, it reads what
is inside VXLAN, GENEVE, GRE, L2TP, IP-in-IP, GTP-U and other tunnels as well
(Enterprise, MSP). The page shows how much of the traffic is carried in
tunnels, over time and by tunnel (its two ends, its kind, and its VNI, key or
session) or by the service inside, the hosts and services inside, and their
conversations. **Look inside** on a tunnel narrows the page to it. NetFlow and
IPFIX records name the outer addresses only, and encrypted tunnels (IPsec,
WireGuard) cannot be read; both are counted as ordinary traffic. The traffic
inside is part of what the tunnel carries, and is never counted a second time.

### Findings

Checked every 5 minutes over the last 10; something lasting an hour is one
growing finding.

| Finding | Meaning |
|---|---|
| Scan, port scan | Small probes to many hosts on one port, or many ports of one host; on UDP, many hosts of which hardly any answers |
| Password guessing | Many short connections to a login service; not from a host that uses the same database every day |
| Lateral movement | File sharing or remote administration to internal hosts that never offered it before |
| Unusual upload | 100 MB in 10 minutes to a new address, three times what came back |
| Flood | 20,000+ small packets/s (ICMP of any size) to one address, ten times its usual rate; for ICMP and unanswered connection attempts one minute at that rate and half the usual rate is enough. Or 100 Mbit/s of UDP that the address does not answer, from many senders or to many ports, five times its usual UDP; this needs both directions in the data. Or one of your own hosts sending somebody 50 pings/s or 1,000 unanswered connection attempts/s for a minute |
| Check-ins | Small connections to one outside address as regular as a timer. Often a program that refreshes something, so low at first; medium after an hour, high when the same host also scans, guesses passwords or shows another sign. Not reported for sites that five or more of your hosts use |
| Threat list | Traffic with a listed address |
| Country/region policy | Traffic with a country/region set in **Settings → Intelligence sources**; a connection from there counts once the internal host answers it (Enterprise, MSP) |
| Device silent | Nothing at all has come from a device for 10 minutes, or for three times its longest pause of late when that is longer. It has to have been heard for an hour before. "Device sending again" follows, with how long it was silent. When no device is heard at all, the finding says to look at this server's network first |
| Link nearly full | Two readings in a row, ten minutes, at 80 % of an interface's speed or more, high from 95 %. It is read from the interface counters (SNMP or sFlow), not from the flows, and needs the speed: the device's own, or `speed=` on the interface's line. "Link relieved" follows once it is 10 points under the limit |

The last two belong to the Enterprise and MSP licences; the 10 minutes and the
80 % are set with the [alerts](#alerts).

From inside your network they are high, from the internet low. **Dealt
with** closes a finding, **Not a problem** silences it for good. Lateral
movement and uploads need a day of history. Through 1:4096 sampling the
demo's attack is found completely; very small scans can hide behind
sampling.

**Traffic limits (Enterprise, MSP).** Add `watch` lines to the inventory to be told when a product line or one address leaves its limits: `watch Shop min=20M drop=50% for=10m`, `watch 203.0.113.10 dir=in max=2G`. The name is a product line or an address; `max` and `min` are bits per second (with k, M or G); `surge` and `drop` are percentages above or below the usual for that time (see below); `dir` is `in`, `out` or `total` (the default); `for` is how many minutes the limit must hold, 5 to 60 (default 10). Each broken limit is one finding (high for a floor or a drop, medium for a ceiling or a surge), sent to the collector like the others, and a "back within limits" finding follows when it recovers. Nothing is said while no flows arrive at all. A surge or a drop is judged against the median of the same time in the last four weeks (at least one earlier week is needed, and a baseline of at least 100 kbit/s). A finding names who the traffic was with (the addresses and ports that grew or fell most), stays one finding while the limit is broken, and is closed only once the traffic has been clear of it with a 10 % margin; the "back within limits" finding states how long it lasted and the peak. The Traffic limits tab of the Integrations page shows the state of each rule, suggests limits from the last 30 days, and tries a limit on the last 7 days (Test) before you add it.

<a id="alerts"></a>**Alerts (Enterprise, MSP).** The Alerts tab of the Integrations page sends a mail, a message to a chat group, or both, when something needs attention. You choose what:

- **Threats and unusual behaviour:** the findings above, high ones only, from medium up, or all. A finding that becomes more severe is sent again.
- **A device has stopped sending**, after the number of minutes given (10; 5 to 1440).
- **A link is nearly full**, from the percentage given (80; 50 to 100).
- **Traffic limit broken:** the `watch` lines of the inventory, as above.
- **The traffic of a busy address suddenly rises or falls.** The addresses are the product VIPs (the `vip=` addresses of `product` lines) whose busiest hour in the last 7 days reached about the threshold (default 3 Gbit/s); they are picked again once a day, busiest first, at most 200. Each is judged against the median of the same time in the last four weeks, so an address busy by day and quiet at night is judged only at the times it is usually above the threshold. The defaults are a rise of 100 %, a fall of 50 %, held for 10 minutes. A fall is not reported while a device that usually exports at that time (at least 1 % of the traffic in the same hours a week earlier) sends no records at all, so a stopped exporter does not look like falling traffic. An address with its own `watch` line is left to that line.
- **That it is over:** when a limit, a device or a link is back to normal.

What is found within a few seconds goes out as one message, the most severe first. At most 30 messages are sent an hour (changeable); what is beyond that is counted and summed up in one message when the hour allows. Messages are written in the language chosen (any of the 16), with times in the time zone of the browser the settings were saved from, names from the inventory, and a link to the Findings page when the address of traffic66 is given.

Mail goes through your SMTP server (TLS, STARTTLS or none, with or without a login). The webhook sends the text message of WeCom, DingTalk, Feishu or Slack, or plain JSON with every finding and its evidence. **Signing secret:** the one a DingTalk or Feishu robot shows when its signature check is on; with plain JSON, each request carries `X-Traffic66-Timestamp` (seconds) and `X-Traffic66-Signature`, the base64 of HMAC-SHA256 with the secret over the timestamp, a line feed and the body. **Test** saves the settings and sends one message both ways. The settings are kept in `notify.json` in the data directory, readable only by the service user, since it holds the SMTP password and the secret; neither is ever shown again. Read with an API token, the settings show the webhook's host only, and an error sending to it names the host only, since a chat webhook's address carries its key. A cloud machine's metadata address (169.254.169.254 and the rest of 169.254.0.0/16, fd00:ec2::254, 100.100.100.200) is refused as the mail server or the webhook, also when a name leads there, and a webhook that answers with a redirect has its answer taken as the result: the redirect is not followed. Settings saved before 2.33 go on sending what they sent, the rises and falls of busy addresses, until you choose more.

**Scheduled report by email (Enterprise, MSP).** The Scheduled report tab of the Integrations page mails the report page of the previous day, week (Monday to Sunday) or month at a chosen hour of the server's clock, through the mail server set on the Alerts tab, to its own recipients or, when none are given, to those of the alerts. The mail is plain text: the total, average, peak and 95th percentile of the traffic, the flows and internal hosts, the 95th percentile of the 20 busiest interfaces, the top hosts, applications and countries/regions, and the number of findings by severity. The first report after turning it on is the next whole period's. A report that could not be sent is tried again half an hour later, and one that fell due while traffic66 was stopped is sent when it starts again, the latest period only. **Send the latest now** sends the last whole period at once. The settings are kept in `report-mail.json` in the data directory.

![Findings: every step of an attack, found through 1:4096 sFlow sampling](images/findings.png)

### Malicious addresses

traffic66 comes with a library of about 150,000 addresses that public blacklists name for attacks, and the exits of the Tor network. Traffic with an address on three blacklists or more is marked on **Threat intel** and in the flow records, in every edition. A host of yours that connected to one and got an answer is a finding (Enterprise, MSP): low, or medium for a hijacked network. Connections coming in from one are not, since every public address is tried by them all day. Trusted addresses are never marked.

With any licence, **Threat intel → Malicious IPs** looks addresses up: a whole address, a network (`185.220.101.0/24`), a range (`192.0.2.10-192.0.2.40`), part of an address (at least 3 characters, `*` for anything), an AS number or the name of an organisation. Your own lists are searched as well. The answer says how many blacklists an address is on, whose it is, and what traffic it had in your network in the last 30 days.

Addresses change hands, so after 90 days without an update the library marks nothing and only answers searches. On the same page an administrator can update it (**Update online**; nothing is downloaded otherwise), clear it, which an upgrade does not undo, or restore the data that came with the program. An update also fetches the hijacked networks from Spamhaus DROP. The data that comes with the program is in the public domain: [IPsum](https://github.com/stamparm/ipsum) and the exit list of the Tor Project. Updating online needs a licence, any of them; without one, new versions of the program bring new data.

**An address marked wrongly.** An administrator clicks **Trust this IP** beside the mark — on **Threat intel**, in the flow records, on a finding or in the library — and gives the reason. From then on no list marks the address, not even after an update; the marks it already has are no longer shown, and findings about nothing but it are closed. The library itself cannot be edited. **Settings → Intelligence sources** lists the trusted addresses with the reason, who added them and when, and **Withdraw** there brings the marks back. An address of your own is another matter: it is on a blacklist because others saw attacks from it, so check the host first. **Threat intel** names your own public addresses that are on blacklists; their traffic is not marked for it.

### Traffic statistics and read-only accounts

**Billing** shows every billing object side by side: summary cards (total, inbound, outbound, inside traffic, object count, the previous period), a trend chart, and a table grouped by product line, IP, subnet or all objects, with share, previous period, change and the 95th percentile per row. The window is today, 7 or 30 days, this month, last month or a custom range; granularity is daily or monthly; rows can be searched and sorted, and selecting a row opens its daily detail, member split and frozen statements. A product line is VIPs billed together: in the **Inventory** pick the type VIP group and give it a name (say "Product A public") and its VIPs, separated by commas; in the inventory text it is `product <name> vip=203.0.113.10,203.0.113.11` (one address belongs to one group only). Rows group by product line, IP group (a `net` inventory line), single IP, subnet or all objects, fifty to a page. The look-up box opens one bill directly: type a single IP, several IPs billed together, or a CIDR range; a near miss is refused with the nearest spelling that works. Selecting a member of a group drills into that single IP, with a breadcrumb back.

**Export** writes the same figures as a file: CSV or JSON, the whole grouping or one file per group in a zip, under a file name you choose — placeholders `{object}`, `{group}`, `{month}`, `{date}`, `{from}` and `{to}` are filled in, and a name that cannot be used is refused with a suggested one. The file carries its counting basis (inbound + outbound, traffic inside the group counted once, sampled flow records, the window and its completeness), so it still says what its numbers mean after it leaves the page. A finished month is also frozen per product line as a **monthly statement** (hourly figures, a SHA-256, never rewritten), listed under the table for download, printing and checking. Billing comes with the Enterprise and MSP licences; a whole subnet can be billed as well.

**Archive resolution.** New address-pair summaries use UTC quarter hours.
Existing summaries retain their original precision. To compare monthly
volumes, use boundaries aligned to the archive resolution. Once flow records
expire, a partial bucket cannot be split exactly. The page flags partial
ranges and the server withholds volume pricing for them. Priced products
and pools continue to use separate five-minute samples for percentile
pricing. A monthly statement requires complete samples for that method.
Already frozen statements are unchanged.

**Pricing.** A product line can carry its price on its inventory line, and the Billing page then shows amounts beside the volumes: accrued this period, a forecast to the period's end, and the previous period's bill. `product Public web vip=203.0.113.5 billing=95 commit=300Mbps price=3000/Mbps` bills the 95th percentile of 5-minute samples — the highest 5% of the month set aside, each sample reading the higher of inbound and outbound (`dir=max`, the default; `dir=in`, `dir=out` and `dir=sum` are the others) — with the commit as the floor that is always billed. `product Shop vip=203.0.113.10 billing=volume included=1TB price=10/GB` bills total volume (`dir` defaults to in+out), the included allowance free and the rest per GB. `tiers=10TB:10,50TB:8,*:6` (volume) or `tiers=100Mbps:3000,*:2000` (95th) prices the overage in bands instead of one price. `pool All services members=Shop,Public_web billing=95 commit=500Mbps price=2500/Mbps` bills several product lines and single addresses as one: the samples are merged first, then the figure is taken, and the commit or allowance is shared; a member's name writes a space as `_`, and member lines show no amount of their own, so nothing is billed twice. `currency ¥` (or `currency $ 2`) says how amounts are written; yen with no decimals is the default. Five-minute samples are kept only for priced objects, for 13 months; a line with no billing fields shows volumes and its 95th percentile, and no amount is guessed for it.

**Customer billing (MSP).** The Customer billing page bills customers by contract. A customer has a currency, a tax rate and a time zone; a contract names the products it bills, its start and end, the day a cycle starts, and its lines: a measure (95th percentile, peak, average or total volume), a direction, a unit, a minimum, price tiers, fixed fees and discounts. A cycle can be previewed while it runs. Once it has ended it is frozen: the invoice, with the measurements behind it, is written once with a SHA-256 and never changed; a correction is a new version, a withdrawal a void, both with a reason. An invoice that rests on incomplete measurements is frozen only on request, with a reason that stays with it. **Billing desk** opens the page: the cycles that are ready to be billed, one by one or all at once, what the running ones have come to so far, and the invoices waiting to be paid or overdue. Payments are recorded on the invoice, in parts if need be. Your company name, tax number and bank account are entered once under **Your billing details** and printed on every invoice issued from then on. The audit log chains every change, and the page checks the chain and every file. Invoices export as CSV or JSON, with the 5-minute measurements on request, and print as an A4 page. Everything is kept in the `billing` folder of the data directory and goes into a backup.

**Upstream cost (MSP).** Administrators see on the same page, under **Cost & margin**, what the bandwidth costs: the margin, the suppliers with their contracts and statements, and the links; the audit log has a part of its own for suppliers. A link is one interface of one device — an upstream's port, an exchange port. A supplier contract names links where a customer contract names products, and is priced with the same rules (measure, direction, minimum, tiers, fees, discounts) from the link's measured rates; its cycles are previewed, frozen, corrected and voided like invoices, and a frozen one shows a chart of the measured rates with the percentile mark. For this the interface counters are kept as 5-minute rates for 13 months; a 5-minute interval the counters covered for less than half (the poller was down, a counter reset) is not used as a measurement. **Supplier statements:** the bill the supplier sent for a cycle can be recorded beside the one worked out here, and the difference is shown in money and percent. **Margin** takes a month and, for each contract's cycle in it, sets the customers' revenue against the suppliers' cost; the cost is shared among the customers by the traffic each carried, and cost that no customer's traffic carried is shown as not allocated. Amounts are added in the first supplier's currency; an amount in another currency is listed apart, not converted. All of it is kept in the `cost` folder of the data directory and goes into a backup; it needs the Enterprise or MSP licence, like customer billing.

With an MSP licence the administrator can, under **Integrations**, give a customer or a business a read-only account bound to one VIP or product line. It signs in like any other account but sees only that object's traffic statistics: a window of at most 14 days, at most 60 queries a minute, no other page and no changes. It cannot change its own password; the administrator resets it. It can export its own figures and download its own line's frozen statements; the server narrows every answer to the bound object, whatever grouping is asked for.

## 9. Offline pcap, terminal UI, local capture

**Offline pcap analysis** shows packet captures (pcap, pcapng) with the same
pages, apart from the live data: `traffic66 a.pcap b.pcapng` starts on
127.0.0.1 and opens the browser (up to 3 files, 3 GB; Ctrl+C deletes the
imported data), or upload up to 3 files of 50 MB on that page. One file is
analysed at a time, each in a database of its own: **Analyse** on a file's
row shows it on every page, and the bar at the top switches to another. It
works on flows, not packet contents. IP fragments are not reassembled: the
fragments after the first carry no ports and show as a flow of their own.
The time range comes from the packets' own timestamps; API callers pass
`from` and `to` that cover it.

![Offline analysis: capture files with their packets, flows and time](images/sandbox.png)

**Terminal UI**: `traffic66 tui` on the traffic66 machine, or
`TRAFFIC66_PASSWORD=… traffic66 tui -server http://192.0.2.50:8066 -user admin`.
Three pages: **1 Top** (busiest clients, servers, applications, ports,
networks and countries/regions by rate; ← → switch, Enter for actions),
**2 Interfaces** (rates, utilisation and reconciliation per device and
interface, with each device's sampling and loss; Enter expands the trend and
top talkers) and **3 Search** (flow records for typed filters such as
`ip:10.0.0.5 net:10.0.0.0/8 asn:13335 port:443 cc:US dev:192.0.2.1`).
Keys: `/` filter, Backspace/`c` remove/clear, `t` time range (5 min to
24 hours), `u` bits/s, bytes or packets/s, `p` pause, `+`/`-` refresh
interval, `w` open the same view in the browser, `?` help, `q` quit; `-lang`
picks the language and `NO_COLOR` turns colours off.

![Terminal UI: Top](images/tui-top.png)

![Terminal UI: Interfaces](images/tui-interfaces.png)

**Local capture** builds flows from a local interface, best a port
connected to a switch's mirror port: `traffic66 interfaces` lists them,
`-capture eth1` captures. On Windows:

```
traffic66.exe interfaces          # list the network cards: name, number, address
traffic66.exe -capture Wi-Fi      # capture on the wireless card (or by number: -capture 2)
```

Linux needs root or `setcap cap_net_raw,cap_net_admin+ep`, macOS root,
Windows [Npcap](https://npcap.com). Captured flows come from the device
`127.0.0.1`. Local capture has no device interfaces or counters, so
**Interface check** has nothing to compare for it.

### Sending findings to a collector

An installation with an Enterprise or MSP licence can send each finding to a syslog collector as it
is first seen:

```
traffic66 serve -syslog siem.example.com:514 -syslog-format cef
```

`-syslog-transport` is `udp`, `tcp` or `tls`; `-syslog-min-sev` is the least
severity worth sending; `-syslog-url https://traffic66.example.com` puts a
link to the finding in each message. `-syslog-ascii` escapes everything
outside ASCII, for collectors that mangle UTF-8.

The format is a choice, because what parses by itself depends on what you
already run:

| `-syslog-format` | read without writing a parser by |
|---|---|
| `cef` (default) | ArcSight, QRadar, Splunk, Graylog, Elastic, Wazuh |
| `leef` | QRadar, natively |
| `json` | Elastic and Splunk — the names are Elastic Common Schema |
| `text` | a person |

The envelope is RFC 5424 either way, and it carries the finding's id, its
type and the sampling rate even when the body is plain text.

Three things make the feed worth counting rather than just reading. The
event type (`scan`, `brute`, `exfil` …) is a stable word that never changes
with the wording or the translation, so a dashboard grouped by it does not
break when a sentence is improved. A finding is **one** event with one id,
sent when it is first seen rather than once per detection pass, so one night
of password guessing is one incident and not forty. And the sampling rate
travels with every message: traffic66 detects on sampled data, so the byte
and packet counts are estimates, and a collector that sums them without
knowing that produces a number nobody can defend.

## 10. Options and data

`traffic66 -h` lists everything. The most used:

| Option | Default | |
|---|---|---|
| `-data` | `traffic66-data` next to the program | data directory |
| `-addr` | `:8066` | web UI; `127.0.0.1:8066` for this machine only |
| `-listen` | `sflow=:6343,netflow=:2055,ipfix=:4739` | UDP collectors; empty disables |
| `-retention-days` | `7` | days of flow detail; summaries are kept 180 days |
| `-min-free` | `auto` | free space kept on the data disk; below it the oldest flow files are removed early (summaries stay); `0` turns it off |
| `-memory` | `0.10` | share of RAM for the database cache |
| `-sampling-wait` | `5m` | how long records wait for a sampling rate |
| `-capture` | | local interface (repeatable) |
| `-no-dns` | | no reverse lookups |

The data directory holds `raw/` (detail, one file per hour),
`traffic66.duckdb` (summaries and counters), `password`, `inventory.txt`,
`license.json`, your logo and databases. Back up with `traffic66 backup` and restore with `traffic66 restore`
(see §12); upgrade by replacing the program file. **Data cleanup** deletes
data older than 7–120 days, or all of it. It also lists the devices with stored traffic: deleting one removes its
flow records and rebuilds the summaries of those hours, for a device whose
traffic should not count (forged or broken exports, a test device). Summaries
older than the flow records (`-retention-days`) keep its share. Block it
first if it is still sending.
Cleanup removes flow data only: the billing figures and the upstream cost
samples are kept.

### Licence

Offered under two standard licences: the [PolyForm Noncommercial License 1.0.0](../LICENSE.md) for noncommercial use (personal use, schools, charities, research, government) and the [PolyForm Free Trial License 1.0.0](../LICENSE-FREE-TRIAL.md) for a company's evaluation of less than 32 days ([LICENSING.md](../LICENSING.md)). Every other use, production use by a company included, needs a commercial licence. The foot of each page shows the installation number; send it to the author, and put the `license.json` you get back in the data directory. Contact: <route66traffic66@gmail.com>.

An administrator can also install it on the page: **Settings → Registration &
purchase**, paste the contents of `license.json` or choose the file, then
**Install**. It is checked before anything is written; a refused licence says
why.

**Editions.** Standard takes the evaluation mark off and makes production use lawful; it also allows 10 accounts. Standard also opens the Interface check page, backups to S3, API tokens, SNMPv3, and the search and online update of the library of malicious addresses. Enterprise adds the Findings, Tunnels, Billing and Inventory pages, the alerts and the scheduled report, the list of devices that report every flow twice, embedded charts, a logo of your own, syslog output and LDAP / AD sign-in. MSP adds customer billing and upstream cost, read-only accounts for customers, and white labelling. Collection and the numbers are the same in every edition. When a licence ends, what it opened closes: a customer's read-only account signs in but finds a note in place of its figures, tokens rest until there is a licence again, an SNMPv3 device is no longer read and its line in **Settings** says why. Backups to S3 go on, so that the end of a licence never costs you your data. Local web accounts: 3 when unregistered, 10 with Standard, any number with Enterprise and MSP; read-only accounts and LDAP / AD sign-ins are not counted.

**White label.** With a licence that grants it (MSP, or added to another licence), an administrator can show the installation under the customer's own product name and help address: **Registration & purchase → White label**. Everyone but the administrators then sees that name instead of traffic66 — in the pages, the browser title, embedded charts and exported file names; without an uploaded logo the name is the logo — and no longer sees the version, the licence or this manual. The program, its options, files, log and metric names keep theirs, so scripts and monitoring are unaffected. If the licence ends, traffic66 is shown again; the name is kept for when it returns.

## 11. Security and troubleshooting

Behind a reverse proxy, see [Reverse proxy](#reverse-proxy).

A fresh installation serves the web UI over HTTPS with a self-signed
certificate it makes itself. An installation that already exists keeps
the scheme it has when it upgrades. Either way it can serve HTTPS
itself, on any installation, registered or not:

```
traffic66 serve -tls                                  # a certificate kept in the data directory
traffic66 serve -tls-cert fullchain.pem -tls-key key.pem   # your own
```

`-tls` makes a certificate for every name this machine answers to, keeps it
in the data directory so it does not change between restarts, replaces it a
month before it runs out, and prints its SHA-256 fingerprint at startup.
Nothing trusts a certificate like that, so a browser warns once: check the
fingerprint, or download `https://<host>:8066/tls.crt` and add it to your
trusted certificates. The key is written readable only by its owner where
that means something; on Windows it is as private as the data directory,
which is also what protects the password file next to it. A proxy in front
works as well, if you would rather hold the certificate there: keep the web
UI on this machine (`-addr 127.0.0.1:8066`) behind `caddy reverse-proxy
--from traffic66.example.com --to 127.0.0.1:8066`, or reach it over an SSH
tunnel. What is worth avoiding is plain HTTP on every
interface, which sends the password and the session cookie across the
network in the clear. Allow the UDP ports only from your devices. SNMP communities and SNMPv3 passwords are stored in clear text in the inventory file, which only its owner can read; use read-only ones. An SNMPv2c community also crosses the network in clear text: prefer SNMPv3 where the device has it.

HTTPS can also be switched on in the page: **Settings → SSL Certificate**. A self-signed certificate (made here, kept for a year, renewed by itself) and an uploaded certificate are free on every installation; automatic Let's Encrypt certificates are a registered feature. The same port then answers both HTTP and HTTPS, and HTTP can be redirected to HTTPS. Automatic certificates need this server reachable from the public internet: the domain must resolve to it, and ports 80 and 443 must reach it (forward them if it sits behind NAT) — without that the authority cannot check the domain, so use a self-signed or uploaded certificate instead. Switching HTTPS off in the page removes the stored certificate and key. When the `-tls` flags are given they win, and the page only reports the certificate in use. A fresh installation starts on HTTPS with a self-signed certificate; switch to plain HTTP in Settings → SSL Certificate, or start with `-http` to force plain HTTP for that run. An existing installation keeps its current scheme when it upgrades.

| Symptom | Fix |
|---|---|
| "waiting for the sampling rate" | Export sampler options, or `unsampled` on the device line |
| Lower than the counters | Interfaces not sampled, loss, or an active timeout over 60 s |
| Higher than the counters | The same traffic sampled on two interfaces or devices |
| Forgot the password | `traffic66 passwd` on the traffic66 machine |
| `Conflicting lock is held` | Another traffic66 uses this data directory |
| `address already in use` | Choose other ports with `-addr` or `-listen` |
| Windows "protected your PC" | **More info** → **Run anyway** |

## 12. Install, upgrade, reverse proxy, monitoring

How to check a download, upgrade without losing data, put traffic66 behind nginx, Caddy or Traefik, and watch it with Prometheus.

### Verify a download

Every release has a `SHA256SUMS` file, a list of the software inside (`traffic66-sbom.cdx.json`, CycloneDX) and a build provenance attestation from GitHub Actions, which proves the archive was built by this repository's release workflow. In the folder with the downloads:

```
sha256sum -c SHA256SUMS --ignore-missing          # Linux
shasum -a 256 -c SHA256SUMS --ignore-missing      # macOS
gh attestation verify traffic66-linux-amd64.tar.gz -R route66traffic66-star/traffic66
```

Windows (PowerShell): `Get-FileHash traffic66-windows-amd64.zip` prints the hash; it must equal the line for that file in `SHA256SUMS`. `gh attestation verify` needs the GitHub CLI and is optional.

### Upgrade and roll back

Stop traffic66, take a backup of the data directory, replace the program file and start it again. As a Linux service:

```
systemctl stop traffic66
/opt/traffic66/traffic66 backup -data /opt/traffic66/traffic66-data -out /opt/traffic66/backup-before-upgrade.tar.gz
tar xzf traffic66-linux-amd64.tar.gz && cp traffic66-linux-amd64/traffic66 /opt/traffic66/
systemctl start traffic66
```

**Backup.** With traffic66 stopped, `traffic66 backup` writes the data directory as one `.tar.gz` with a SHA-256 for every file, and reads it back before keeping it. `-no-raw` leaves out the flow detail, which is most of the size; the summaries, and so past totals and billing figures, stay in the database. `traffic66 restore -check FILE` checks a snapshot at any time. `traffic66 restore FILE` restores it into the default data directory when it is empty (add `-data DIR` only for a custom directory); with `-force` a directory that holds something is moved aside, never deleted. Keep snapshots on another disk or machine.

**Backup to S3 while running (Standard, Enterprise, MSP).** With `-s3-bucket`, traffic66 backs itself up to Amazon S3, or to an S3-compatible store with `-s3-endpoint` (most self-hosted ones also want `-s3-path-style`), without stopping: the database is copied as it was at one moment while collection goes on, and the copy is sent with the small files (users, licence, billing, certificates) as one `.tar.gz`. Each flow file is sent once; a later backup names the files it already holds instead of sending them again, so after the first one a backup sends the database and the hours sealed since. The copy of the database needs about its size free on the data disk for the length of a backup, on top of what the disk guard keeps free (`-min-free`); without that room the backup is not started. Backups are counted from the newest one in the bucket, so a restart does not put one off; a start never takes one by itself, so one that is overdue waits a whole `-s3-every` from the start, and one that failed is tried again after half an hour. Each installation needs a folder of its own (`-s3-prefix`): a backup into a folder whose latest backup is another installation's is refused. The credentials come from `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` (and `AWS_SESSION_TOKEN` for temporary ones). By default a backup is taken once a day and the newest 30 are kept: `-s3-every` changes how often (`0` takes none), and `-s3-keep N` keeps the newest N (`0` keeps all); older ones are deleted, and with them every object no backup kept needs. Flow files in the archive directory are not sent unless `-s3-archive` is given; a restore then puts them in the folder `archive` of the data directory, where traffic66 finds them. A backup holds what the data directory holds, unencrypted: the password hashes, the licence, the SMTP password and webhook of the alerts, and the private key of the HTTPS certificate among them; use a bucket only this installation can read, with encryption at rest, and an `https://` endpoint (with a plain `http://` endpoint on another machine, the start and `traffic66 restore` warn that the backups cross the network unencrypted). `-s3-sse AES256` has the store encrypt each backup with keys it manages, `-s3-sse aws:kms` with a KMS key (`-s3-sse-kms-key`, or the account's default); without it the bucket's default applies, which on Amazon S3 is AES256. A self-hosted store refuses these unless it has encryption set up. Set `TRAFFIC66_S3_PASSPHRASE` and traffic66 encrypts each backup on this machine before sending it (AES-256-GCM, with a key made from the passphrase), so the store holds nothing it can read; only the list of a backup's files stays readable. Once a folder holds encrypted backups, a backup without the passphrase, or with another, is refused, and `traffic66 restore` needs the same variable. Keep the passphrase somewhere other than this machine: without it the backups cannot be restored. Turning encryption on sends every flow file once more, encrypted. `traffic66 restore -s3-bucket BUCKET -s3-list` lists the backups; `traffic66 restore -s3-bucket BUCKET` restores the newest (`-s3-backup NAME` another) into an empty data directory, checking every file against its SHA-256 before anything is moved into place.

To roll back, stop traffic66 and put back the old program and restore the backup. A version never guesses at data written in a newer format: it stops with a message naming the version that wrote it. Start it with another `-data` directory, or go back to the newer version. Each start logs when the data was last written by another version.

After a power cut or `kill -9`, the next start rebuilds the summaries of the last hours from the flow detail, so the 24-hour and longer views lose nothing, and logs that it did.

### Reverse proxy

traffic66 refuses sign-ins and changes from a page whose address does not match the address traffic66 sees, so another website cannot act in your name. Behind a reverse proxy, let the proxy pass the browser's host name on (the `Host`, `X-Forwarded-Host` or `Forwarded` header), or tell traffic66 its public address:

```
traffic66 serve -addr 127.0.0.1:8066 -public-url https://traffic66.example.com
```

The default port (`:443` for https, `:80` for http) may be written or left out. traffic66 must be at the root of its host name, not under a path such as `/traffic66/`. When a request is refused for this reason, the sign-in page and the other pages say so, instead of "wrong password". Keep the web UI on this machine (`-addr 127.0.0.1:8066`) so that it is reached only through the proxy.

Failed sign-ins are counted per account and per client address: five failures in a minute lock that one account from that one address for a minute, and no other account. Directly connected, the client address is the address the connection comes from. Behind a proxy every connection comes from the proxy itself, so name the proxy with `-trusted-proxies` and have it pass `X-Forwarded-For`. traffic66 reads that header from the end, where each proxy adds the address it was reached from: the last address that is not one of the proxies named is the client, so an address the client wrote into the header itself is not believed:

```
traffic66 serve -addr 127.0.0.1:8066 -public-url https://traffic66.example.com -trusted-proxies 127.0.0.1
```

Single addresses and CIDR ranges both work, comma separated (`-trusted-proxies 127.0.0.1,10.0.0.0/8`). Without it, traffic66 cannot tell the users behind the proxy apart: failed sign-ins against one account from anywhere behind the proxy add up under the proxy's address, and a read-only account's rate limit is shared by everyone behind it. Name only proxies you control — the header from a trusted peer is believed without checking, so a peer that is not really your proxy could name any client address it likes. From every other peer the header is ignored, which is why it is off by default.

The scheme is passed on the same way. A proxy that ends HTTPS and forwards in plain HTTP says so with `X-Forwarded-Proto: https`; traffic66 then marks the session cookie Secure, sends HSTS when its certificate is a trusted one, and lets the request through when Strict HTTPS is on (Settings → SSL Certificate). That header is believed from a proxy on the same machine (a loopback address such as `127.0.0.1`) and from those named in `-trusted-proxies`, and from no other peer. `X-Forwarded-Host` and `Forwarded` are believed from the same proxies only, and of a header that lists several values, the last one counts: it is the one the proxy in front of traffic66 added. A proxy on another machine is therefore named there.

**nginx** (the default `proxy_set_header Host $proxy_host;` sends the internal address, so set it):

```
server {
    listen 443 ssl;
    server_name traffic66.example.com;
    ssl_certificate     /etc/ssl/traffic66.crt;
    ssl_certificate_key /etc/ssl/traffic66.key;
    client_max_body_size 200m;
    location / {
        proxy_pass http://127.0.0.1:8066;
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

**Caddy** passes the host name by itself and gets a certificate for it:

```
traffic66.example.com {
    reverse_proxy 127.0.0.1:8066
}
```

**Traefik** passes the host name by itself (`passHostHeader` is on by default); dynamic configuration for the file provider:

```
http:
  routers:
    traffic66:
      rule: Host(`traffic66.example.com`)
      entryPoints: [websecure]
      tls: {}
      service: traffic66
  services:
    traffic66:
      loadBalancer:
        servers:
          - url: http://127.0.0.1:8066
```

### How much traffic it handles

What counts is the number of records, not the speed of the links. A record is one NetFlow or IPFIX flow record, or one sFlow sample; the foot of the overview shows how many arrive a second (**Ingest**). At these rates no record was lost:

| Format | Web pages | Records per second | Measured for | Archives completed (records) |
|---|---|---|---|---|
| NetFlow v9 | none open | 10,000 | 84 min | 1 (2,768,142) |
| IPFIX | none open | 10,000 | 93 min | 1 (24,458,300) |
| sFlow | none open | 10,000 | 92 min | 1 (20,886,720) |
| NetFlow v9 | three people opening pages all the time | 5,000 | 95 min | 2 (25,811,670) |
| sFlow | three people opening pages all the time | 5,000 | 58 min | 1 (11,574,480) |

Measured in January 2027 with NetFlow v9, IPFIX and sFlow and the default options on a cloud server with 4 vCPUs (Intel Xeon, 2.6 GHz), 16 GB of memory and an SSD, with 10 devices sending. A smaller machine handles less.

- **Archiving:** a few minutes after every full hour traffic66 archives the records of that hour; new ones are stored as usual meanwhile. At 10,000 IPFIX records a second, archiving 24,458,300 records took 3 minutes.
- **Pages count too:** a page reads the records of its time range, and while a long query runs, new records wait in memory. At 10,000 records a second with three people opening pages all the time, the memory of the database ran out once in 46 minutes: traffic66 restarted itself, and about 50 seconds of records were lost.
- **Not confirmed:** archiving a whole hour at 10,000 records a second, which is 36,000,000 records. The largest archive completed without loss at that rate held 24,458,300. Higher rates were not measured.
- **To check:** **Dropped** at the foot of the overview and `traffic66_records_dropped_total` in `/metrics` count every record traffic66 had no room for. As long as they stay at 0, it keeps up.
- **Memory and disk:** allow traffic66 8 GB of memory, as the Linux service example does with `MemoryMax=8G`. Archiving about 40,000,000 records needs about 6 GB of free disk for those minutes. A day of flow detail takes about 32 GB at 10,000 records a second; the summaries come on top.
- **As link speed** (calculated, not measured): the sFlow samples a second are the packets a second divided by the sampling rate. 10,000 samples a second at 1 in 4,096 are about 260 Gbit/s with packets of 800 bytes.

### Monitoring

`/metrics` serves traffic66's own health in the Prometheus format: records received, refused and dropped, datagrams per collector port, write errors and disk use. It needs a sign-in like the rest of the web UI; give Prometheus a user of its own (`traffic66 passwd -user prometheus`) and its password:

```
scrape_configs:
  - job_name: traffic66
    scheme: https
    basic_auth:
      username: prometheus
      password: '…'
    static_configs:
      - targets: ['traffic66.example.com']
```

### Command-line help

`traffic66 help` lists the commands; `traffic66 help <command>` or `traffic66 <command> -h` shows a command's options with examples.

```
traffic66 help
traffic66 help serve
traffic66 help pcap
```
