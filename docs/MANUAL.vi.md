[English](MANUAL.md) | [中文](MANUAL.zh.md) | [हिन्दी](MANUAL.hi.md) | [Español](MANUAL.es.md) | [العربية](MANUAL.ar.md) | [Français](MANUAL.fr.md) | [বাংলা](MANUAL.bn.md) | [Português](MANUAL.pt.md) | [Bahasa Indonesia](MANUAL.id.md) | [اردو](MANUAL.ur.md) | [Русский](MANUAL.ru.md) | [Deutsch](MANUAL.de.md) | [日本語](MANUAL.ja.md) | **Tiếng Việt** | [한국어](MANUAL.ko.md) | [繁體中文](MANUAL.zh-tw.md)

# traffic66 — Bộ thu thập và phân tích lưu lượng NetFlow, sFlow và IPFIX

Phân tích luồng sFlow, NetFlow và IPFIX trong một chương trình duy nhất: ai
đang dùng băng thông, lưu lượng đi đâu, và số liệu có khớp với bộ đếm giao
diện của chính thiết bị hay không, trên giao diện web và giao diện dòng lệnh
(terminal).

Một giải pháp tự lưu trữ thay thế ntopng, ElastiFlow, pmacct kết hợp Grafana,
hoặc các module phân tích luồng của PRTG và SolarWinds NTA, dùng cho giám sát
mạng (network monitoring), giám sát băng thông (bandwidth monitoring), tìm
top talkers, phát hiện DDoS và quét mạng, phân tích pcap, mà không cần
Elasticsearch, Kafka hay một cơ sở dữ liệu riêng.

- Một file thực thi duy nhất cho Windows, Linux; không phải cài cơ sở dữ liệu, chạy được khi không có Internet.
- Dữ liệu lưu lượng nằm trên chính máy chủ của bạn: không có telemetry, không gửi gì cho chúng tôi hay bất kỳ dịch vụ đám mây nào. traffic66 chỉ kết nối tới những nơi bạn cấu hình (máy chủ DNS, SNMP tới thiết bị của bạn, máy chủ syslog hoặc LDAP) hoặc khi bạn bấm cập nhật cơ sở dữ liệu địa lý.
- sFlow v5, NetFlow v5/v9 và IPFIX trên bất kỳ cổng UDP nào, hoặc bắt gói tin trực tiếp trên một giao diện.
- Đối chiếu số liệu với bộ đếm giao diện (sFlow hoặc SNMP) và giải thích vì sao chúng chênh lệch.
- Phát hiện quét mạng, dò mật khẩu, di chuyển ngang (lateral movement), tải lên bất thường, tấn công flood và lưu lượng liên quan đến danh sách mối đe dọa, kể cả khi lấy mẫu.
- `traffic66 capture.pcap` phân tích file bắt gói tin mà không cần cấu hình gì.
- 16 ngôn ngữ. Miễn phí cho mục đích phi thương mại; doanh nghiệp được đánh giá dưới 32 ngày, sau đó cần giấy phép thương mại ([giấy phép](#licence)).

![Tổng quan: các phát hiện đang mở, băng thông theo ứng dụng so với cùng thời điểm hôm qua, các client và dịch vụ hàng đầu](images/overview.png)

<sub>Mọi ảnh chụp màn hình đều lấy từ `traffic66 demo`, một mạng doanh nghiệp mô phỏng.</sub>

<a id="contents"></a>

## Mục lục

1. [Bắt đầu nhanh](#1-quick-start)
2. [Ví dụ](#2-examples)
3. [Người dùng và mật khẩu](#3-users-and-passwords)
4. [Gửi luồng từ thiết bị](#4-send-flows-from-your-devices)
5. [Kiểm tra luồng đã về](#5-check-that-flows-arrive)
6. [Giao diện và bộ đếm](#6-interfaces-and-counters)
7. [Tên, quốc gia và danh sách mối đe dọa](#7-names-countries-and-threat-lists)
8. [Sử dụng giao diện web](#8-using-the-web-ui)
9. [Phân tích pcap ngoại tuyến, giao diện terminal, bắt gói tin cục bộ](#9-offline-pcap-terminal-ui-local-capture)
10. [Tùy chọn và dữ liệu](#10-options-and-data)
11. [Bảo mật và xử lý sự cố](#11-security-troubleshooting)
12. [Cài đặt, nâng cấp, reverse proxy, giám sát](#12-install-upgrade-reverse-proxy-monitoring)

<a id="1-quick-start"></a>

<a id="1-try-the-demo"></a>

## 1. Bắt đầu nhanh

1. Tải gói cho hệ điều hành của bạn: [Releases](https://github.com/route66traffic66-star/traffic66/releases/latest): `traffic66-linux-amd64.tar.gz`, `traffic66-linux-arm64.tar.gz`, `traffic66-windows-amd64.zip`.
2. Giải nén rồi chạy chương trình:

```
tar xzf traffic66-linux-amd64.tar.gz
cd traffic66-linux-amd64
./traffic66
```

Windows: giải nén `traffic66-windows-amd64.zip` rồi chạy `traffic66.exe`. Khi nhấp đúp, chương trình chạy sau một biểu tượng ở vùng thông báo: trình duyệt mở giao diện web, nhật ký ghi vào `traffic66.log` trong thư mục dữ liệu, và **Thoát** trong menu của biểu tượng sẽ dừng nó gọn gàng. Khi chạy từ terminal, chương trình chạy trong terminal đó và Ctrl+C sẽ dừng nó.



Sau đó:

- Giao diện web: `http://<IP máy chủ>:8066`. Lắng nghe trên mọi card mạng.
- Đăng nhập: người dùng `admin`, mật khẩu `traffic66`. Lần đăng nhập đầu bắt buộc đặt mật khẩu mới.
- Cho thiết bị gửi về IP máy chủ: sFlow UDP 6343, NetFlow v5/v9 UDP 2055, IPFIX UDP 4739 (mọi card mạng; mỗi cổng nhận mọi giao thức).
- **Linux, tùy chọn:** không cần thay đổi gì trên hệ thống để bắt đầu. Nếu sau này `netstat -su` cho thấy lỗi bộ đệm nhận tăng dần khi tải cao, tăng `net.core.rmem_max` có thể giúp; lệnh nằm trong ví dụ dịch vụ Linux bên dưới.

<a id="2-examples"></a>

<a id="2-install"></a>

## 2. Ví dụ

<a id="command-cheat-sheet"></a>

### Bảng lệnh nhanh

| Việc | Lệnh |
|---|---|
| Thu sFlow 6343, NetFlow v5/v9 2055, IPFIX 4739 (mặc định) | `./traffic66` |
| Chỉ sFlow, UDP 6343 | `./traffic66 -listen sflow=:6343` |
| Chỉ NetFlow v5/v9 cổng 2055 và IPFIX cổng 4739 | `./traffic66 -listen netflow=:2055,ipfix=:4739` |
| Cổng UDP khác | `./traffic66 -listen netflow=:9995,sflow=:6344` |
| Collector chỉ trên một IP | `./traffic66 -listen sflow=10.0.0.5:6343,netflow=10.0.0.5:2055,ipfix=10.0.0.5:4739` |
| Giao diện web trên IP và cổng chỉ định | `./traffic66 -addr 10.0.0.5:8080` |
| Giao diện web chỉ trên máy này | `./traffic66 -addr 127.0.0.1:8066` |
| Giao diện web qua HTTPS | bật mặc định trên bản cài mới; `./traffic66 -tls` buộc bật |
| Giao diện web qua HTTP thường | `./traffic66 -http` |
| Thư mục dữ liệu | `./traffic66 -data /var/lib/traffic66` |
| Giữ chi tiết flow 7 ngày | `./traffic66 -retention-days 7` |
| Bộ nhớ: 20% RAM cho cơ sở dữ liệu | `./traffic66 -memory 0.20` |
| Liệt kê card mạng để bắt gói tại chỗ | `./traffic66 interfaces` |
| Bắt gói card mạng máy này (Linux) | `sudo ./traffic66 -capture eth0 -listen ""` |
| Bắt gói card mạng máy này (macOS) | `sudo ./traffic66 -capture en0 -listen ""` |
| Bắt gói card mạng máy này (Windows, cần Npcap) | `.\traffic66.exe -capture Wi-Fi -listen ""` |
| Đặt hoặc đặt lại mật khẩu admin (thêm -data DIR nếu dùng) | `./traffic66 passwd` |
| Đặt mật khẩu admin ngẫu nhiên và in ra | `./traffic66 passwd -generate` |
| Thêm người dùng hoặc đổi mật khẩu | `./traffic66 passwd -user alice` |
| Liệt kê người dùng | `./traffic66 passwd -list` |
| Mật khẩu chỉ cho lần chạy này (script, container) | `TRAFFIC66_PASSWORD='S3cret-pass' ./traffic66` |
| Giao diện terminal trên máy traffic66 | `./traffic66 tui` |
| Giao diện terminal tới máy chủ từ xa | `TRAFFIC66_PASSWORD='S3cret-pass' ./traffic66 tui -server http://192.0.2.50:8066 -user admin` |
| Ngôn ngữ giao diện terminal | `./traffic66 tui -lang ja` |
| Phân tích file capture | `./traffic66 capture.pcap` |
| Gửi flow thử tới collector | `./traffic66 simulate -to 192.0.2.50` |
| Demo với thiết bị mô phỏng | `./traffic66 demo` |
| Tất cả tùy chọn | `./traffic66 serve -h` |

Ngôn ngữ giao diện web: chọn ở cuối menu (không có cờ). Còn lại: `traffic66 serve -h`.

<a id="device-configuration"></a>

### Cấu hình thiết bị

`192.0.2.50` là traffic66, `192.0.2.1` là thiết bị; timeout và tỉ lệ lấy mẫu: [mục 4](#4-send-flows-from-your-devices).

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

### Mở tường lửa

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

Chỉ cho phép các cổng bộ thu từ những thiết bị xuất dữ liệu tới máy chủ này. Địa chỉ nguồn UDP có thể bị giả mạo, nên bất kỳ ai tới được các cổng này đều có thể gửi lưu lượng bịa đặt. Datagram mang địa chỉ của thiết bị chỉ bị chặn bởi bộ lọc ở biên mạng, nơi từ chối các gói từ ngoài vào mang địa chỉ của chính bạn.

**Thiết bị được phép.** Bản thân bộ thu cũng có thể từ chối. Trên trang **Cài đặt**, ở mục **Thiết bị được phép**, quản trị viên khai báo các địa chỉ và mạng được đọc. Khi danh sách còn trống, mọi nguồn gửi đều được đọc, nên thiết bị đầu tiên không cần khai báo. **Chọn thiết bị** hiển thị các địa chỉ đã gửi dữ liệu từ khi khởi động; những địa chỉ có tên trong sổ quản lý và những địa chỉ gửi liên tục đã được chọn sẵn. Hãy xem lại trước khi bật danh sách, vì có thể có địa chỉ giả mạo. Từ đó, datagram từ bất kỳ địa chỉ nào khác bị loại bỏ ngay khi đến, và trang hiển thị các nguồn gửi bị từ chối, mỗi nguồn có một nút để cho phép: đó là cách thêm thiết bị về sau. Căn cứ là địa chỉ mà datagram đến từ đó, với sFlow cũng vậy, không phải địa chỉ tác nhân ghi bên trong; với thiết bị phía sau bộ chuyển tiếp, hãy khai báo bộ chuyển tiếp. Datagram giả mạo mang địa chỉ trong danh sách vẫn được đọc, nên danh sách bổ sung cho tường lửa chứ không thay thế. Danh sách được lưu trong `allowed.txt` ở thư mục dữ liệu, mỗi dòng một địa chỉ hoặc mạng, và được đọc khi khởi động.

Bộ thu chỉ giữ một lượng trạng thái có giới hạn. Tính chung tất cả exporter NetFlow và IPFIX, nó giữ tối đa 100.000 template, 1.048.576 trường template và 32 MB data set đang chờ template của chúng, cùng tối đa 250.000 bản ghi đang chờ tốc độ lấy mẫu; một phiên exporter giữ tối đa 512 template, và một địa chỉ nguồn được mở tối đa 256 observation domain. Bảng chứa được 10.000 exporter (agent sFlow: 10.000, tối đa 1.024 từ một địa chỉ nguồn). Khi bảng đầy, exporter chưa gửi bản ghi nào sẽ nhường chỗ cho exporter mới, exporter im lặng quá 10 phút cũng vậy. Các exporter đang gửi bản ghi vẫn giữ chỗ của mình.

### Giao diện web chỉ trên máy này, truy cập qua SSH

```
./traffic66 -addr 127.0.0.1:8066                 # on the server
ssh -L 8066:127.0.0.1:8066 user@192.0.2.50        # on your PC, then open http://127.0.0.1:8066
```

### Chạy như dịch vụ: Linux (systemd)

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

Gợi ý về bộ đệm nhận trong [Bắt đầu nhanh](#1-quick-start) cũng áp dụng ở đây — không có nó, nhân hệ điều hành có thể bỏ các datagram luồng khi tải cao:

```
echo 'net.core.rmem_max=16777216' | sudo tee /etc/sysctl.d/90-traffic66.conf && sudo sysctl --system
sysctl net.core.rmem_max   # should print 16777216
sudo systemctl daemon-reload && sudo systemctl enable --now traffic66
journalctl -u traffic66 -f
```

### Chạy như dịch vụ: Windows

```
New-Service -Name traffic66 -DisplayName traffic66 -StartupType Automatic `
  -BinaryPathName '"C:\traffic66\traffic66.exe" -data C:\traffic66\traffic66-data'
sc.exe failure traffic66 reset= 86400 actions= restart/60000/restart/60000/restart/60000
Start-Service traffic66
```

traffic66 chạy như một dịch vụ Windows: `Stop-Service traffic66` và việc tắt Windows đều dừng nó một cách gọn gàng, còn nhật ký được ghi vào `traffic66.log` trong thư mục dữ liệu. Bản cài đặt trước đây thiết lập dưới dạng tác vụ theo lịch vẫn chạy được, nhưng dừng tác vụ sẽ kết thúc chương trình ngay; để chuyển sang dịch vụ, chạy `Unregister-ScheduledTask -TaskName traffic66` rồi chạy các dòng ở trên.

### Chạy như dịch vụ: macOS

Giải nén vào `/usr/local/traffic66`, gỡ cờ quarantine, chạy `traffic66 passwd -data "/Library/Application Support/traffic66"`, rồi khởi động bằng LaunchDaemon có `ProgramArguments` là chương trình, `-data` và thư mục đó, cùng `RunAtLoad` và `KeepAlive`.

<a id="3-users-and-passwords"></a>

## 3. Người dùng và mật khẩu

Bản cài đặt mới đăng nhập bằng `admin` / `traffic66`, và lần đăng nhập đầu
tiên sẽ yêu cầu đặt mật khẩu mới trước khi hiển thị bất cứ thứ gì khác (bản
demo giữ nguyên `traffic66`). Sau đó, mục **Tài khoản** ở cuối menu dùng để
đổi mật khẩu; quản trị viên (`admin`) cũng thêm, xóa người dùng và đặt lại
mật khẩu cho họ tại đây. Cũng có thể đăng nhập bằng LDAP / Active Directory
([bên dưới](#đăng-nhập-bằng-ldap--active-directory)).

Người dùng được lưu dưới dạng hash có salt trong file `password` ở thư mục
dữ liệu. Có thể làm điều tương tự trên máy chạy traffic66 bằng một lệnh (thêm
`-data …` nếu traffic66 chạy với tùy chọn đó):

| Mục đích | Lệnh |
|---|---|
| Đổi mật khẩu của `admin` | `traffic66 passwd` |
| Thêm `alice` hoặc đổi mật khẩu của cô ấy | `traffic66 passwd -user alice` |
| Xóa `alice` | `traffic66 passwd -user alice -delete` |
| Liệt kê người dùng | `traffic66 passwd -list` |

Thay đổi có hiệu lực ngay. Ngoài việc quản lý người dùng, mọi người dùng có
quyền như nhau. Với script và container, `TRAFFIC66_PASSWORD=…` (hoặc `-password`) trong lần chạy đó chỉ chấp nhận `-user`
với mật khẩu ấy; các tài khoản trong tệp mật khẩu được giữ nguyên nhưng không
dùng đến, và không thể đổi người dùng hay mật khẩu từ giao diện web hoặc
`/api/users` (chúng trả lời `409 accounts_fixed`). Năm lần sai mật khẩu trong một phút sẽ chặn
địa chỉ đó trong một phút.

Tùy chọn `-password` cũng làm được như vậy cho một lần chạy, nhưng đã bị loại bỏ dần: mật khẩu trên dòng lệnh nhìn thấy được trong danh sách tiến trình, vì vậy hãy dùng `TRAFFIC66_PASSWORD` hoặc tệp mật khẩu. Điều này cũng áp dụng cho `traffic66 tui -password`.

### Đăng nhập bằng LDAP / Active Directory

Bản cài đặt có giấy phép Enterprise hoặc MSP có thể cho mọi người đăng nhập bằng tài khoản thư mục. Thiết lập với tư cách `admin` tại **Cài đặt → Xác thực bên ngoài**, hoặc trên dòng lệnh:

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

| Tùy chọn | |
|---|---|
| `-ldap` | `ldaps://host` (cổng 636), hoặc `ldap://host` (389), được mã hóa bằng StartTLS |
| `-ldap-bind-dn` | một tài khoản dịch vụ được đọc người và nhóm; mật khẩu lấy từ `-ldap-bind-password-file`, `-ldap-bind-password-cmd` hoặc `TRAFFIC66_LDAP_PASSWORD` |
| `-ldap-base` | nơi tìm người |
| `-ldap-group` | thành viên được đăng nhập; để trống thì cho mọi người mà bộ lọc người dùng tìm thấy |
| `-ldap-admin-group` | thành viên đăng nhập với quyền quản trị |
| `-ldap-preset` | `ad` (mặc định) hoặc `openldap`: các bộ lọc bên dưới |
| `-ldap-user-filter`, `-ldap-group-filter`, `-ldap-name-attr` | để đổi các bộ lọc của preset |
| `-ldap-ca` | một tổ chức chứng thực PEM cho chứng chỉ của thư mục, khi của hệ thống không bao gồm |
| `-ldap-insecure` | cho phép `ldap://` không có StartTLS; khi đó mật khẩu đi qua mạng không được mã hóa |

Thiết lập lưu trên trang được giữ trong `ldap.json` ở thư mục dữ liệu (chỉ
người dùng của traffic66 đọc được, vì nó chứa mật khẩu tài khoản dịch vụ) và từ
đó được ưu tiên hơn các tùy chọn. **Chạy thử** trên trang thực hiện một lần đăng
nhập từng bước (kết nối, tài khoản dịch vụ, tìm người dùng, mật khẩu, nhóm) và
cho thấy nó dừng ở đâu, trước khi lưu bất cứ điều gì.

Một lần đăng nhập diễn ra thế này: tài khoản dịch vụ tìm đúng một mục khớp với
tên đã gõ (`sAMAccountName` hoặc `userPrincipalName` trên AD, `uid` trên
OpenLDAP; tài khoản AD bị vô hiệu hóa không được tìm thấy), traffic66 kiểm tra
mật khẩu bằng cách bind dưới mục đó, rồi tra người đó trong các nhóm.
Nhóm AD được tính dù lồng sâu đến đâu. Tên tìm thấy hai lần, mật khẩu trống
và người không thuộc nhóm nào đều bị từ chối.

- Tên trùng với một tài khoản cục bộ luôn chỉ tài khoản cục bộ; thư mục không
  được hỏi. `admin` luôn là cục bộ, và là cách vào khi thư mục ngừng hoạt động.
- Người dùng thư mục đăng nhập bằng tên mà thư mục lưu cho họ, nên
  `Alice` và `alice@corp.example` là cùng một người.
- Ai bị vô hiệu hóa hoặc bị đưa ra khỏi nhóm sẽ mất phiên trong vòng
  năm phút. Nếu không kết nối được thư mục, các phiên vẫn tiếp tục và
  lần đăng nhập mới được báo điều đó.
- Quản trị viên thư mục được thay đổi bản cài, nhưng không được đổi tài khoản
  cục bộ hay thiết lập thư mục: những thứ đó do `admin` cục bộ giữ.
- Nếu giấy phép hết hạn, đăng nhập bằng thư mục dừng lại; tài khoản cục bộ và
  mọi thứ khác vẫn hoạt động.
- Các cách đăng nhập mà chương trình dùng (token API, xác thực Basic) dành cho tài khoản
  cục bộ.

<a id="4-send-flows-from-your-devices"></a>

## 4. Gửi luồng từ thiết bị

`192.0.2.50` là traffic66, `192.0.2.1` là thiết bị. Đặt active timeout là 60
giây, cho thiết bị NetFlow/IPFIX xuất sampler options, và lấy mẫu **chiều vào
trên mọi giao diện** (hoặc chỉ các giao diện biên): khi đó mỗi gói tin chỉ được
tính một lần. Tỷ lệ lấy mẫu sFlow: khoảng 1:1000 cho 1 Gb/s, 1:4096 cho
10 Gb/s, 1:8192 cho 40/100 Gb/s.

Cấu hình cho Cisco, Huawei, H3C, Juniper, Arista, MikroTik và softflowd: [Ví dụ → Cấu hình thiết bị](#device-configuration).

<a id="5-check-that-flows-arrive"></a>

## 5. Kiểm tra luồng đã về

**Cài đặt** liệt kê trong vài giây mọi thiết bị đang gửi dữ liệu: giao thức,
tỷ lệ lấy mẫu, tỷ lệ mất, các giao diện được lấy mẫu, và cần sửa gì khi trạng
thái không phải màu xanh. Mất mẫu sFlow được tách thành mất trên đường truyền
(tăng `net.core.rmem_max` nếu `netstat -su` báo lỗi bộ đệm) và mẫu do chính
thiết bị bỏ.

Ngay sau khi khởi động, phải chờ một chút là bình thường: biểu đồ chậm khoảng một phút, dữ liệu NetFlow v9/IPFIX chờ template của thiết bị, và bản ghi từ thiết bị chưa gửi tỷ lệ lấy mẫu được giữ tối đa 5 phút (`-sampling-wait`), sau đó tính 1:1 và được đánh dấu tại đây.

![Cài đặt: từng thiết bị với giao thức, lấy mẫu, tỷ lệ mất và việc cần sửa](images/sources.png)

Thiếu thiết bị? Chạy `sudo tcpdump -ni any udp port 6343 or udp port 2055
or udp port 4739`: không thấy gì nghĩa là do định tuyến, tường lửa hoặc cấu
hình thiết bị; có gói tin nhưng **Cài đặt** không hiển thị gì nghĩa là do
tường lửa cục bộ hoặc `-listen`. Chạy `traffic66 simulate -to 192.0.2.50` từ
một máy khác để kiểm tra đường đi bằng thiết bị mô phỏng.

<a id="netflow-v5-devices-that-report-every-flow-twice"></a>

### Thiết bị báo mỗi luồng hai lần

Một thiết bị xuất cả lưu lượng vào và ra (ví dụ `ip flow ingress` cùng với `ip flow egress`) báo mỗi luồng hai lần. NetFlow v5, và một số mẫu NetFlow v9 và IPFIX, không cho biết báo cáo nào là chiều nào. traffic66 tự nhận ra thiết bị như vậy và đếm mỗi luồng một lần; không cần đặt gì. **Cài đặt** nêu các giao diện liên quan (Enterprise, MSP), để bạn có thể tắt một chiều.

<a id="6-interfaces-and-counters"></a>

## 6. Giao diện và bộ đếm

Số liệu luồng là ước lượng (số mẫu × tỷ lệ lấy mẫu). **Kiểm tra giao diện**
so sánh chúng với bộ đếm giao diện của thiết bị (bộ đếm sFlow, hoặc SNMP qua
một dòng `snmp` trong Tên) và giải thích vì sao chênh lệch: giao diện không
được lấy mẫu, cùng một lưu lượng bị lấy mẫu hai lần, mất trên đường truyền,
hoặc không rõ tỷ lệ lấy mẫu. Mỗi giao diện có một biểu đồ bit/s và một biểu đồ
gói/s, chiều vào màu xanh lá, chiều ra màu xanh dương, bộ đếm là nét đứt.

**SNMP.** Thiết bị sFlow gửi kèm bộ đếm. Thiết bị NetFlow và IPFIX thì không: với chúng, trang hiển thị **Đọc bộ đếm qua SNMP** (quản trị viên, giấy phép bất kỳ). Nhập community hoặc người dùng SNMPv3, việc đối chiếu bắt đầu sau vài phút. Ở dòng SNMP trong **Cài đặt**, bấm vào thiết bị để sửa hoặc xóa.

Trên mỗi dòng, **✎** đặt tên và một nhãn ngắn (ví dụ *uplink*), còn **☆**
đặt giao diện đó làm mặc định (★), là giao diện các trang sẽ mở ra.

Thiết bị chỉ lấy mẫu một số giao diện cũng sẽ hiển thị đầu bên kia của các
luồng đó. Những **giao diện đối diện** này được liệt kê cuối cùng bằng chữ
nhỏ màu xám: chúng chỉ chứa lưu lượng đi qua giao diện được lấy mẫu. Giao diện
được lấy mẫu được xác định từ data source của sFlow hoặc trường flowDirection
(IPFIX 61); nếu không có, đó là giao diện mang 90% lưu lượng của thiết bị.

![Kiểm tra giao diện: lưu lượng của từng giao diện, và ước lượng từ luồng đặt cạnh bộ đếm của thiết bị](images/interfaces.png)

traffic66 đã tự dùng tỷ lệ mà thiết bị áp dụng, chờ khi chưa biết tỷ lệ, bù
phần mất khi xuất, rải các luồng dài ra theo từng phút, và cộng thêm 18 byte
overhead Ethernet cho mỗi gói tin với NetFlow/IPFIX (`-l2-overhead`).

<a id="7-names-countries-and-threat-lists"></a>

## 7. Tên, quốc gia và danh sách mối đe dọa

Nhấp vào bất kỳ địa chỉ nào và chọn **Đặt tên…**, hoặc dùng
**Sổ quản lý**. Tên được lưu trong `inventory.txt` ở thư mục dữ liệu:

```
net    10.10.0.0/16    Office LAN                  # your networks
net    203.0.113.0/24  Public servers country=JP    # country: lines on the world map
device 192.0.2.1       Core router
device 192.0.2.9       Branch firewall unsampled    # exports every packet
iface  192.0.2.1 3     ISP uplink speed=1000000000 tag=uplink default
host   10.10.3.27      Finance PC
snmp   192.0.2.1       public                       # read counters over SNMPv2c
snmp   192.0.2.9       s3cret  10.99.0.9:161        # other management address
product Shop vip=203.0.113.10,203.0.113.11  # tính cước chung (mức sử dụng: Enterprise, MSP; tính cước khách hàng: MSP)
product Acme vip=198.51.100.0/23  # khách hàng dùng trọn cả mạng, tối đa 4.096 địa chỉ
```

Các dải địa chỉ private luôn được coi là của bạn. Thay đổi có hiệu lực khi
nhấn **Lưu**, không cần khởi động lại.

**Trang Sổ quản lý** (Enterprise, MSP) là sổ ghi những gì bạn vận hành, có thẻ riêng cho thiết bị, giao diện và kênh truyền, mạng, địa chỉ và dòng sản phẩm. Cạnh mỗi dòng là điều các luồng cho biết về nó: lưu lượng, lần nhận gần nhất, số địa chỉ đang dùng của mạng, và phân vị 95 của giao diện trong 30 ngày so với tốc độ hoặc băng thông cam kết. Một dòng có lưu lượng, không có, **chưa đăng ký** (có gửi lưu lượng nhưng không có trong sổ; thiết bị và giao diện có thể đăng ký cùng lúc), hoặc có **lưu lượng bất thường** (đã ghi là dự kiến, dự phòng hoặc ngừng dùng). Mở một dòng để sửa: vị trí (địa điểm, phòng, tủ, vị trí U và chiều cao), hãng, mẫu, số sê-ri, nhà mạng, số kênh, băng thông cam kết, VLAN, người phụ trách, trạng thái và ghi chú. **Tủ** vẽ các thiết bị trong tủ của chúng. **Xuất** ghi ra CSV; **Nhập** trước hết cho thấy mục nào sẽ được thêm, đổi hoặc bị từ chối, rồi ghi tất cả hoặc không ghi gì. **Thay đổi** cho biết ai đã đổi gì và khi nào. Tất cả được giữ trong `inventory.txt` trên cùng các dòng đó (`device 192.0.2.1 Core router site=HQ rack=A03 u=38`); khoảng trắng trong giá trị viết là `_`, dấu gạch dưới là `%5F`, và dấu `#` đứng riêng mở đầu ghi chú.

Quốc gia và mạng (AS) dùng được ngay với các cơ sở dữ liệu Lite miễn phí của
DB-IP ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), "IP
Geolocation by DB-IP", [db-ip.com](https://db-ip.com)); **Cài đặt** dùng để
cập nhật chúng, hoặc thay bằng file MaxMind GeoLite2, IPinfo Lite hay
IPtoASN. Đường biên bản đồ: [Natural Earth](https://www.naturalearthdata.com).

![Địa lý & mạng: lưu lượng bên ngoài theo quốc gia trên bản đồ thế giới](images/geo.png)

Danh sách mối đe dọa được tải lên tại **Cài đặt → Nguồn tình báo**: một tệp hoặc nội dung dán, mỗi dòng một địa chỉ, dải mạng hoặc số AS (`AS64500`), hoặc tệp CSV xuất ra, lấy địa chỉ đầu tiên của mỗi dòng. Danh sách áp dụng ngay cho các luồng đến sau đó, có thể kèm ghi chú và ngày hết hạn, sau ngày đó không còn khớp. traffic66 không bao giờ tự tải danh sách. **Địa chỉ tin cậy** trên cùng trang không khớp với danh sách nào, chẳng hạn máy quét hoặc máy chủ DNS của bạn. Tệp đặt tại `<data>/threats/<name>.txt` cũng được đọc khi khởi động. Các kết quả khớp hiển thị trong **Tình báo mối đe dọa**, kèm quốc gia/vùng và mạng (AS) của phía bên kia. **Tìm kiếm hồi tố** dùng một danh sách để tìm trong bản ghi luồng 30 ngày gần nhất, nên cả các liên lạc trước khi tải lên cũng được tìm thấy (Enterprise, MSP).

![Tình báo mối đe dọa: một máy nội bộ đang gửi dữ liệu tới một địa chỉ nằm trong danh sách mối đe dọa](images/threats.png)

<a id="8-using-the-web-ui"></a>

## 8. Sử dụng giao diện web

Mọi giá trị trên mọi trang đều nhấp được: **Chỉ hiện mục này** / **Loại trừ
mục này** (bộ lọc áp dụng cho mọi trang), **Xem bản ghi luồng**, **Xem chi
tiết** (một trang riêng về một máy hoặc dịch vụ), **Đặt tên…**, **Tra cứu
trực tuyến**, **Sao chép**.

| Trang | Nội dung |
|---|---|
| Tổng quan | Băng thông hiện tại, lưu lượng trong khoảng thời gian, máy nội bộ và máy bên ngoài đang hoạt động, và mức khớp giữa luồng với bộ đếm của thiết bị; băng thông theo ứng dụng (tổng, chiều vào hoặc chiều ra) so với hôm qua hoặc tuần trước; hướng lưu lượng và giao thức; client và dịch vụ hàng đầu; phát hiện; trạng thái thu thập |
| TOP | 66 phiên hội thoại lớn nhất, sắp xếp theo cột bất kỳ, hoặc nhóm theo ứng dụng, mạng, phân đoạn, thiết bị, kiểu đóng gói (encapsulation), VLAN; 33 máy dùng nhiều nhất |
| Chi tiết lưu lượng | Biểu đồ vòng: máy chủ và các client của chúng (hoặc ngược lại), và dịch vụ |
| Đường đi luồng | Máy → ứng dụng → quốc gia, hoặc client → dịch vụ → máy chủ, hoặc theo mạng |
| Kiểm tra giao diện | Từng giao diện theo thời gian so với bộ đếm của nó; tên, nhãn, giao diện mặc định |
| Bản ghi luồng | Từng luồng riêng lẻ, cập nhật trực tiếp mỗi 5 giây hoặc cho khoảng thời gian bất kỳ |
| Đường hầm | Những gì chạy trong đường hầm ([bên dưới](#tunnels)); giấy phép Enterprise và MSP |
| Phát hiện, Tình báo mối đe dọa | Những gì cần chú ý ([bên dưới](#findings)); lưu lượng với các địa chỉ trong danh sách |
| Địa lý & mạng | Bản đồ thế giới theo quốc gia, các mạng (AS) theo thời gian |
| Tích hợp | Gửi phát hiện tới bộ thu syslog ([bên dưới](#sending-findings-to-a-collector)) và liên kết cho các nền tảng khác; có trong giấy phép Enterprise và MSP |
| Sổ quản lý | Thiết bị, giao diện và kênh truyền, mạng, địa chỉ và dòng sản phẩm bên cạnh lưu lượng của chúng; tủ, nhập và xuất, lịch sử thay đổi |
| Cài đặt | Các thẻ: **Cài đặt** (thiết bị, lấy mẫu, tỷ lệ mất, SNMP, cơ sở dữ liệu), **Tài khoản**, **Đăng ký & mua** (số cài đặt, giấy phép, logo) |
| Phân tích pcap offline, Dọn dữ liệu | File bắt gói tin ([bên dưới](#9-offline-pcap-terminal-ui-local-capture)); xóa dữ liệu cũ |

Menu được nhóm theo mục đích; trang mà giấy phép không mở có hình khóa và nằm cuối. Bấm vào tên nhóm để thu gọn, **Thu gọn tất cả** thu gọn mọi nhóm, và ngôi sao cạnh một trang đưa nó lên **Mục yêu thích** ở trên cùng, nhóm này luôn mở. Trình duyệt ghi nhớ cho từng người dùng. Trên điện thoại, menu có Tổng quan, TOP, Chi tiết lưu lượng, Tình báo mối đe dọa và Phát hiện; phần còn lại dành cho máy tính.

Phía trên các trang: **Giao diện** (tất cả, hoặc một giao diện được lấy mẫu;
khi đó các trang lưu lượng chỉ hiển thị lưu lượng đi qua giao diện đó), khoảng
thời gian (15 hoặc 30 phút, 1, 6, 12 hoặc 24 giờ, 7 hoặc 30 ngày, hoặc tùy
chọn; nút ghi 15M, 30M, 1H, 6H, 12H, 1D, 1W, 30D: M phút, H giờ, D ngày, W
tuần), tự động làm mới (mỗi 20 giây đến 5 phút, tùy khoảng thời gian) và **Sao
chép liên kết** để lưu đúng khung nhìn hiện tại. Ngôn ngữ và giao diện màu
(Sáng, Đen, Xanh mòng két, Cam, Nửa đêm; nút bấm chuyển sang giao diện kế
tiếp) nằm ở đầu menu, dưới logo, cùng phiên bản và trạng thái đăng ký. Biểu đồ
dừng ở thời điểm dữ liệu còn đầy đủ: với NetFlow/IPFIX là trễ bằng thời gian
thiết bị xuất dữ liệu (tối đa 2 phút). Khoảng thời gian trên 6 giờ bắt đầu từ
đầu giờ chẵn; một giao diện trong 7 hoặc 30 ngày phải đọc dữ liệu luồng chi
tiết, nên chậm hơn và chỉ lùi về được đến mức dữ liệu chi tiết còn được lưu.

![TOP: 66 phiên hội thoại lớn nhất, sắp xếp theo cột bất kỳ](images/topn.png)

![Chi tiết lưu lượng: máy chủ cùng các client, và dịch vụ cùng các máy chủ, dưới dạng biểu đồ vòng](images/traffic.png)

![Chi tiết một máy: các phát hiện liên quan, lưu lượng, các máy nó trao đổi, dịch vụ, quốc gia và các luồng mới nhất](images/detail.png)

![Đường đi luồng: máy nào dùng ứng dụng nào tới quốc gia nào](images/paths.png)

![Trang tổng quan bằng tiếng Trung](images/overview-zh.png)

<a id="tunnels"></a>

### Đường hầm

Đường hầm che đi ai đang nói chuyện. Khi thiết bị gửi tiêu đề gói được lấy mẫu (sFlow), hoặc traffic66 bắt gói tại chỗ, trang này cho thấy những gì chạy trong VXLAN, GENEVE, GRE, L2TP, GTP-U và các đường hầm khác (Enterprise, MSP): lưu lượng theo thời gian theo đường hầm hoặc theo dịch vụ, cùng các máy, dịch vụ và cuộc trao đổi bên trong; **Xem bên trong** thu hẹp trang vào một đường hầm. NetFlow và IPFIX chỉ cho địa chỉ bên ngoài, còn IPsec và WireGuard không đọc được. Phần bên trong không bị đếm lần thứ hai.

<a id="findings"></a>

### Phát hiện

Kiểm tra mỗi 5 phút trên 10 phút gần nhất; một hiện tượng kéo dài một giờ sẽ
là một phát hiện duy nhất được cập nhật dần.

| Phát hiện | Ý nghĩa |
|---|---|
| Quét mạng, quét cổng | Các gói dò nhỏ tới nhiều máy trên một cổng, hoặc tới nhiều cổng của một máy |
| Dò mật khẩu | Nhiều kết nối ngắn tới một dịch vụ đăng nhập |
| Di chuyển ngang | Chia sẻ file hoặc quản trị từ xa tới các máy nội bộ trước đây chưa từng cung cấp dịch vụ đó |
| Tải lên bất thường | 100 MB trong 10 phút tới một địa chỉ mới, gấp ba lượng dữ liệu nhận về |
| Flood | Trên 20.000 gói nhỏ/s tới một địa chỉ, gấp mười lần mức thông thường |
| Danh sách mối đe dọa | Lưu lượng với một địa chỉ trong danh sách |
| Chính sách quốc gia/vùng | Lưu lượng với quốc gia/vùng đặt trong **Cài đặt → Nguồn tình báo**; kết nối từ đó chỉ được tính khi máy nội bộ trả lời (Enterprise, MSP) |
| Thiết bị ngừng gửi | Không có gì đến từ một thiết bị trong 10 phút, hoặc trong ba lần khoảng nghỉ dài nhất gần đây của nó nếu lâu hơn; một phát hiện khác theo sau khi nó gửi lại (Enterprise, MSP) |
| Đường truyền gần đầy | Một giao diện ở mức 80 % tốc độ trở lên trong mười phút, đọc từ bộ đếm (SNMP hoặc sFlow); một phát hiện khác theo sau khi đã thông thoáng (Enterprise, MSP) |

Xuất phát từ bên trong mạng của bạn thì mức độ cao, từ Internet thì thấp. **Đã
xử lý** đóng một phát hiện, **Không phải sự cố** tắt hẳn phát hiện đó. Di
chuyển ngang và tải lên cần một ngày lịch sử. Với tỷ lệ lấy mẫu 1:4096, cuộc
tấn công trong bản demo vẫn được phát hiện đầy đủ; các đợt quét rất nhỏ có thể
bị lọt qua do lấy mẫu.

**Giới hạn lưu lượng (Enterprise, MSP).** Thêm các dòng `watch` vào kho thiết bị để được báo khi một dòng sản phẩm hoặc một địa chỉ vượt khỏi giới hạn: `watch Shop min=20M drop=50% for=10m`, `watch 203.0.113.10 dir=in max=2G`. Tên là dòng sản phẩm hoặc địa chỉ; `max` và `min` tính bằng bit mỗi giây (kèm k, M hoặc G); `surge` và `drop` là phần trăm cao hơn hoặc thấp hơn cùng thời điểm một tuần trước; `dir` là `in`, `out` hoặc `total` (mặc định); `for` là số phút giới hạn phải kéo dài, từ 5 đến 60 (mặc định 10). Mỗi giới hạn bị phá là một phát hiện (cao với ngưỡng dưới và sụt giảm, trung bình với ngưỡng trên và tăng vọt), được gửi tới bộ thu như các phát hiện khác, và khi hồi phục sẽ có thêm phát hiện «đã trở lại trong giới hạn». Không báo gì khi hoàn toàn không có flow nào đến. Tăng vọt hay sụt giảm được so với trung vị của cùng giờ trong bốn tuần gần nhất (cần ít nhất một tuần trước đó và mức cơ sở tối thiểu 100 kbit/s). Phát hiện ghi rõ lưu lượng đi với ai (các địa chỉ và cổng thay đổi nhiều nhất), vẫn là một phát hiện chừng nào giới hạn còn bị vượt, và chỉ đóng khi lưu lượng đã trở lại với biên 10%; phát hiện «đã trở lại trong giới hạn» ghi thời gian kéo dài và đỉnh. Thẻ «Giới hạn lưu lượng» ở trang Tích hợp cho thấy trạng thái từng quy tắc, gợi ý giới hạn từ 30 ngày gần nhất và chạy thử giới hạn trên 7 ngày gần nhất (Chạy thử) trước khi thêm.

<a id="alerts"></a>**Cảnh báo (Enterprise, MSP).** Thẻ Cảnh báo của trang Tích hợp gửi email, hoặc tin nhắn tới WeCom, DingTalk, Feishu, Slack hoặc webhook JSON. Bạn chọn gửi những gì: mối đe dọa và hành vi bất thường từ một mức độ trở lên, thiết bị đã ngừng gửi, đường truyền gần đầy, vượt giới hạn lưu lượng, việc một địa chỉ bận đột ngột tăng hoặc giảm (một VIP sản phẩm có giờ bận nhất trong 7 ngày qua đạt ngưỡng, mặc định 3 Gbit/s, so với cùng thời điểm trong bốn tuần qua), và khi đã kết thúc. Những gì được phát hiện cùng lúc đi trong một tin; tối đa 30 tin mỗi giờ, phần còn lại được tóm tắt. Tin nhắn dùng ngôn ngữ đã chọn, giờ theo múi giờ của bạn, kèm liên kết tới traffic66. Khóa bí mật của robot DingTalk hoặc Feishu có bật chữ ký nhập vào **Khóa bí mật để ký**. **Gửi thử** gửi một tin. Cài đặt nằm trong `notify.json`, chỉ người dùng của dịch vụ đọc được; mật khẩu và khóa bí mật không bao giờ hiện lại.

**Báo cáo định kỳ qua email (Enterprise, MSP).** Thẻ Báo cáo định kỳ ở trang Tích hợp gửi qua email trang báo cáo của ngày, tuần (thứ Hai đến Chủ nhật) hoặc tháng trước vào một giờ chọn theo đồng hồ máy chủ, qua máy chủ email thiết lập ở thẻ Cảnh báo, tới người nhận riêng của nó hoặc, nếu không có, tới người nhận cảnh báo. Email là văn bản thuần: tổng, trung bình, đỉnh và phân vị 95 của lưu lượng, các luồng và host nội bộ, phân vị 95 của 20 giao diện bận nhất, các host, ứng dụng và quốc gia/khu vực hàng đầu, cùng số phát hiện theo mức độ nghiêm trọng. Báo cáo đầu tiên sau khi bật là của kỳ trọn vẹn kế tiếp. Báo cáo gửi không được sẽ thử lại nửa giờ sau, và báo cáo đến hạn khi traffic66 đang dừng sẽ được gửi khi nó chạy lại, chỉ cho kỳ gần nhất. **Gửi bản gần nhất ngay** gửi ngay kỳ trọn vẹn gần nhất. Thiết lập được lưu trong `report-mail.json` ở thư mục dữ liệu.

![Phát hiện: từng bước của một cuộc tấn công, được phát hiện qua lấy mẫu sFlow 1:4096](images/findings.png)

<a id="malicious-addresses"></a>

### Địa chỉ độc hại

traffic66 có sẵn một kho khoảng 150.000 địa chỉ bị các danh sách đen công khai nêu là nguồn tấn công, cùng các nút thoát của mạng Tor. Lưu lượng với địa chỉ có trong ba danh sách đen trở lên được đánh dấu ở **Tình báo mối đe dọa** và trong bản ghi luồng, ở mọi phiên bản. Máy của bạn kết nối tới địa chỉ như vậy và nhận phản hồi sẽ thành một phát hiện (Enterprise, MSP): mức thấp, hoặc trung bình với mạng bị chiếm đoạt. Kết nối đến từ các địa chỉ đó thì không, vì mọi địa chỉ công cộng đều bị chúng dò thử cả ngày. Địa chỉ tin cậy không bao giờ bị đánh dấu.

Với bất kỳ giấy phép nào, **Tình báo mối đe dọa → Kho IP độc hại** tra cứu được: một địa chỉ đầy đủ, một mạng (`185.220.101.0/24`), một dải (`192.0.2.10-192.0.2.40`), một phần địa chỉ (ít nhất 3 ký tự, `*` là bất kỳ), số AS hoặc tên tổ chức. Các danh sách của bạn cũng được tra. Kết quả cho biết địa chỉ có trong bao nhiêu danh sách đen, thuộc về ai và có bao nhiêu lưu lượng trong mạng của bạn 30 ngày qua.

Địa chỉ có thể đổi chủ, nên sau 90 ngày không cập nhật, kho không đánh dấu gì nữa và chỉ để tra cứu. Trên cùng trang, quản trị viên có thể cập nhật (**Cập nhật trực tuyến**; ngoài ra không tải gì xuống), xóa sạch (nâng cấp chương trình không đưa trở lại) hoặc khôi phục dữ liệu đi kèm. Khi cập nhật, các mạng bị chiếm đoạt cũng được lấy từ Spamhaus DROP. Dữ liệu đi kèm thuộc phạm vi công cộng: [IPsum](https://github.com/stamparm/ipsum) và danh sách nút thoát của Tor Project. Cập nhật trực tuyến cần giấy phép, loại nào cũng được; không có giấy phép thì phiên bản mới của chương trình mang theo dữ liệu mới.

**Địa chỉ bị đánh dấu nhầm.** Quản trị viên bấm **Tin cậy IP này** cạnh dấu (trong **Tình báo mối đe dọa**, bản ghi luồng, phát hiện hoặc kho) và ghi lý do. Từ đó không danh sách nào đánh dấu địa chỉ ấy nữa, kể cả sau khi cập nhật; các dấu đã có không còn hiển thị và những phát hiện chỉ liên quan đến nó được đóng lại. Bản thân kho không sửa được. **Cài đặt → Nguồn tình báo** liệt kê các địa chỉ tin cậy kèm lý do, người thêm và ngày; bấm **Hủy** thì dấu trở lại. Với địa chỉ của chính bạn thì khác: nó nằm trong danh sách đen vì bên ngoài đã thấy tấn công từ đó, nên hãy kiểm tra máy trước. **Tình báo mối đe dọa** nêu các địa chỉ công cộng của bạn có trong danh sách đen; lưu lượng của chúng không bị đánh dấu vì lý do đó.

### Thống kê lưu lượng và tài khoản chỉ đọc

Trang **Hóa đơn** hiển thị mọi đối tượng hóa đơn cạnh nhau: thẻ tóm tắt (tổng, vào, ra, lưu lượng nội bộ, số đối tượng, kỳ trước), xu hướng, và bảng nhóm theo dòng sản phẩm, IP, mạng con hoặc mọi đối tượng, với tỷ trọng, kỳ trước, thay đổi và phân vị 95 ở mỗi hàng. Khoảng thời gian là hôm nay, 7 hoặc 30 ngày, tháng này, tháng trước hoặc khoảng tùy chọn; độ chi tiết theo ngày hoặc theo tháng. Các hàng có thể tìm, sắp xếp, và chọn một hàng sẽ mở chi tiết theo ngày, phần tách thành viên và báo cáo đã đóng băng của nó. Dòng sản phẩm là các VIP được tính cước chung: trong sổ quản lý ghi `product <tên> vip=203.0.113.10,203.0.113.11` (mỗi địa chỉ chỉ thuộc một dòng). Các dòng nhóm theo dòng sản phẩm, nhóm IP (dòng `net` trong kho), IP đơn, mạng con hoặc mọi đối tượng, năm mươi dòng mỗi trang. Hộp tra cứu mở hóa đơn trực tiếp: nhập một IP đơn, nhiều IP tính chung hoặc dải CIDR; nhập gần đúng bị từ chối kèm cách viết gần nhất dùng được. Chọn thành viên của nhóm sẽ vào IP đơn đó, với breadcrumb để quay lại.

**Xuất** ghi cùng các con số ra tệp: CSV hoặc JSON, toàn bộ nhóm hoặc mỗi nhóm một tệp trong zip, với tên tệp bạn chọn — `{object}`, `{group}`, `{month}`, `{date}`, `{from}` và `{to}` được điền vào, và tên không dùng được sẽ bị từ chối kèm gợi ý. Tệp mang theo cơ sở tính của nó (vào + ra, lưu lượng nội bộ tính một lần, bản ghi luồng được lấy mẫu, khoảng và tính đầy đủ), để ngoài trang vẫn rõ ý nghĩa của các con số. Tháng đã kết thúc cũng được đóng băng theo từng dòng sản phẩm thành **báo cáo tháng** (số theo giờ, SHA-256, không bao giờ viết lại), liệt kê dưới bảng để tải xuống, in và kiểm tra. Hóa đơn có trong giấy phép Enterprise và MSP; cũng có thể tính theo cả một mạng con.

**Định giá.** Một dòng sản phẩm có thể mang giá trên dòng kiểm kê của nó, và trang Tính phí khi đó hiển thị số tiền bên cạnh lưu lượng: phát sinh trong kỳ, dự báo cuối kỳ và hóa đơn kỳ trước. `product Public web vip=203.0.113.5 billing=95 commit=300Mbps price=3000/Mbps` tính phân vị 95 của các mẫu năm phút — 5% cao nhất của tháng bị loại, mỗi mẫu đọc giá trị lớn hơn giữa vào và ra (`dir=max`, mặc định; cũng có `dir=in`, `dir=out`, `dir=sum`) — với cam kết là mức sàn luôn được tính. `product Shop vip=203.0.113.10 billing=volume included=1TB price=10/GB` tính tổng lưu lượng (`dir` mặc định vào+ra), lượng bao gồm miễn phí và phần còn lại theo GB. `tiers=10TB:10,50TB:8,*:6` (lưu lượng) hoặc `tiers=100Mbps:3000,*:2000` (95) định giá phần vượt theo bậc thay vì một giá. `pool All services members=Shop,Public_web billing=95 commit=500Mbps price=2500/Mbps` tính nhiều dòng sản phẩm và địa chỉ đơn lẻ như một: các mẫu được gộp trước, rồi mới lấy giá trị, và cam kết hoặc lượng bao gồm được chia sẻ; tên thành viên viết khoảng trắng là `_`, và các dòng thành viên không hiển thị số tiền riêng, không gì bị tính hai lần. `currency ¥` (hoặc `currency $ 2`) quy định cách viết số tiền; yên không thập phân là mặc định. Mẫu năm phút chỉ được giữ cho đối tượng có giá, 13 tháng; dòng không có trường tính phí hiển thị lưu lượng và giá trị 95 của nó, và không số tiền nào bị đoán.

**Tính phí khách hàng (MSP).** Trang Tính phí khách hàng tính phí khách hàng theo hợp đồng. Khách hàng có một đơn vị tiền tệ, một mức thuế và một múi giờ; hợp đồng nêu các sản phẩm được tính phí, ngày bắt đầu và kết thúc, ngày một chu kỳ bắt đầu, và các dòng của nó: một phép đo (phân vị 95, đỉnh, trung bình hoặc tổng lưu lượng), một hướng, một đơn vị, mức tối thiểu, các bậc giá, phí cố định và chiết khấu. Một chu kỳ có thể xem trước khi đang chạy. Khi đã kết thúc, chu kỳ bị đóng băng: hóa đơn, cùng các phép đo làm cơ sở, được ghi một lần với SHA-256 và không bao giờ thay đổi; hiệu chỉnh là một phiên bản mới, rút lại là hủy bỏ, cả hai kèm lý do. Hóa đơn dựa trên các phép đo chưa đầy đủ chỉ bị đóng băng khi được yêu cầu, với lý do đi kèm nó. Nhật ký kiểm toán xâu chuỗi mọi thay đổi, và trang kiểm tra chuỗi cùng từng tệp. Hóa đơn xuất ra CSV hoặc JSON và in thành một trang A4. Mọi thứ được lưu trong thư mục `billing` của thư mục dữ liệu và nằm trong bản sao lưu. **Bàn thu phí** liệt kê các chu kỳ cần lập hóa đơn, số tiền đến nay của chu kỳ đang chạy, hóa đơn chờ thu và quá hạn; khoản thanh toán được ghi ngay trên hóa đơn.

**Chi phí đường truyền (MSP).** Quản trị viên xem chi phí băng thông trên cùng trang, ở thẻ **Chi phí và biên lợi nhuận**: biên lợi nhuận, nhà cung cấp và đường truyền; nhật ký kiểm tra có phần riêng cho nhà cung cấp. Một đường link là một giao diện của một thiết bị — cổng của nhà cung cấp upstream, cổng tại điểm trao đổi. Hợp đồng nhà cung cấp ghi đường link ở chỗ hợp đồng khách hàng ghi sản phẩm, và được tính giá theo cùng quy tắc (cách đo, chiều, mức tối thiểu, bậc giá, phí, chiết khấu) từ tốc độ đo được của đường link; các kỳ của nó được xem trước, chốt, sửa và hủy như hóa đơn, và kỳ đã chốt có biểu đồ tốc độ đo được kèm vạch phân vị. Vì vậy bộ đếm giao diện được giữ dưới dạng tốc độ 5 phút trong 13 tháng; khoảng 5 phút mà bộ đếm phủ chưa tới một nửa (bộ thu thập dừng, bộ đếm bị đặt lại) không được dùng làm số đo. **Hóa đơn nhà cung cấp:** hóa đơn nhà cung cấp gửi cho một kỳ có thể được ghi bên cạnh hóa đơn tính ở đây, và chênh lệch hiển thị bằng tiền và phần trăm (xanh dưới 1%, vàng dưới 5%). **Biên lợi nhuận** lấy một tháng và, với mỗi kỳ hợp đồng trong tháng đó, đặt doanh thu từ khách hàng cạnh chi phí nhà cung cấp; chi phí được chia cho khách hàng theo lưu lượng mỗi khách đã mang, và chi phí không do lưu lượng của khách nào mang hiển thị là chưa phân bổ. Số tiền được cộng theo đơn vị tiền tệ của nhà cung cấp đầu tiên; số tiền bằng tiền tệ khác được liệt kê riêng, không quy đổi. Tất cả được lưu trong thư mục `cost` của thư mục dữ liệu và nằm trong bản sao lưu; như tính phí khách hàng, cần giấy phép Enterprise hoặc MSP.

**Tài khoản chỉ đọc (MSP).** Trong **Tích hợp**, quản trị viên có thể cấp cho bộ phận nghiệp vụ một tài khoản chỉ đọc gắn với một VIP hoặc dòng sản phẩm. Tài khoản này đăng nhập như mọi tài khoản, nhưng chỉ xem được thống kê lưu lượng của đối tượng đó: khoảng thời gian tối đa 14 ngày, tối đa 60 truy vấn mỗi phút, không có trang nào khác và không được thay đổi gì. Tài khoản không tự đổi được mật khẩu; quản trị viên sẽ đặt lại. Nó có thể xuất số liệu của mình và tải báo cáo đã đóng băng của dòng mình; máy chủ thu hẹp mọi câu trả lời vào đối tượng đã gắn, bất kể nhóm nào được yêu cầu.

<a id="9-offline-pcap-terminal-ui-local-capture"></a>

## 9. Phân tích pcap ngoại tuyến, giao diện terminal, bắt gói tin cục bộ

**Phân tích pcap offline** hiển thị file bắt gói tin (pcap, pcapng) bằng
chính các trang trên, trừ dữ liệu trực tiếp: `traffic66 a.pcap b.pcapng` khởi
động trên 127.0.0.1 và mở trình duyệt (tối đa 3 file, 3 GB; Ctrl+C sẽ xóa dữ
liệu đã nhập), hoặc tải lên tối đa 3 file 50 MB ngay trên trang đó. Mỗi lần
chỉ phân tích một file, mỗi file trong một cơ sở dữ liệu riêng: **Phân tích**
trên dòng của một file sẽ hiển thị file đó trên mọi trang, và thanh phía trên
dùng để chuyển sang file khác. Công cụ làm việc trên luồng, không phải nội
dung gói tin. Các mảnh IP không được ghép lại: các mảnh sau mảnh đầu không mang cổng và hiện thành một luồng riêng. Khoảng thời gian lấy từ dấu thời gian của chính các gói; bên gọi API truyền `from` và `to` bao trùm khoảng đó.

![Phân tích ngoại tuyến: các file bắt gói tin cùng số gói, số luồng và thời gian](images/sandbox.png)

**Giao diện terminal**: `traffic66 tui` trên máy chạy traffic66, hoặc
`TRAFFIC66_PASSWORD=… traffic66 tui -server http://192.0.2.50:8066 -user admin`.
Ba trang: **1 Top** (máy khách, máy chủ, ứng dụng, cổng, mạng (AS) và quốc gia/vùng lãnh thổ theo tốc độ; ← → chuyển, Enter mở thao tác), **2 Giao diện** (tốc độ, mức sử dụng và đối soát theo thiết bị và giao diện, cùng tỷ lệ lấy mẫu và mất mát của từng thiết bị; Enter mở rộng xu hướng và máy/ứng dụng hàng đầu) và **3 Tìm kiếm** (bản ghi flow theo bộ lọc như `ip:10.0.0.5 net:10.0.0.0/8 asn:13335 port:443 cc:US dev:192.0.2.1`). Phím: `/` lọc, Backspace/`c` bỏ/xóa hết, `t` khoảng thời gian (5 phút đến 24 giờ), `u` bit/s, byte hoặc gói/s, `p` tạm dừng, `+`/`-` chu kỳ làm mới, `w` mở cùng chế độ xem trên trình duyệt, `?` trợ giúp, `q` thoát; `-lang` chọn ngôn ngữ, `NO_COLOR` tắt màu.

![Giao diện terminal: Top](images/tui-top.png)

![Giao diện terminal: giao diện mạng](images/tui-interfaces.png)

**Bắt gói tin cục bộ** dựng luồng từ một giao diện trên máy, tốt nhất là một
cổng nối với cổng mirror của switch: `traffic66 interfaces` liệt kê các giao
diện, `-capture eth1` để bắt gói. Trên Windows:

```
traffic66.exe interfaces          # list the network cards: name, number, address
traffic66.exe -capture Wi-Fi      # capture on the wireless card (or by number: -capture 2)
```

Linux cần quyền root hoặc `setcap cap_net_raw,cap_net_admin+ep`, macOS cần
root, Windows cần [Npcap](https://npcap.com). Luồng bắt được sẽ mang thiết bị
nguồn là `127.0.0.1`. Bắt gói tin cục bộ không có giao diện hay bộ đếm của
thiết bị, nên **Kiểm tra giao diện** không có gì để so sánh.

<a id="sending-findings-to-a-collector"></a>

### Gửi phát hiện tới bộ thu

Bản cài đặt có giấy phép Enterprise hoặc MSP có thể gửi mỗi phát hiện tới bộ thu syslog ngay khi nó xuất hiện lần đầu:

```
traffic66 serve -syslog siem.example.com:514 -syslog-format cef
```

`-syslog-transport` là `udp`, `tcp` hoặc `tls`; `-syslog-min-sev` là mức nghiêm trọng thấp nhất đáng gửi; `-syslog-url https://traffic66.example.com` thêm liên kết tới phát hiện vào mỗi thông điệp. `-syslog-ascii` thoát mọi ký tự ngoài ASCII, cho bộ thu làm hỏng UTF-8.

Định dạng có thể chọn, vì cái gì tự phân tích được phụ thuộc vào những gì bạn đang chạy:

| `-syslog-format` | đọc được mà không cần viết bộ phân tích |
|---|---|
| `cef` (mặc định) | ArcSight, QRadar, Splunk, Graylog, Elastic, Wazuh |
| `leef` | QRadar, sẵn có |
| `json` | Elastic và Splunk — tên theo Elastic Common Schema |
| `text` | con người |

Lớp bọc ngoài luôn là RFC 5424, và mang id của phát hiện, loại của nó và tỷ lệ lấy mẫu ngay cả khi phần thân là văn bản thường.

Ba điều khiến luồng này đáng để đếm chứ không chỉ để đọc. Loại sự kiện (`scan`, `brute`, `exfil` …) là một từ cố định không bao giờ đổi theo cách diễn đạt hay bản dịch, nên bảng điều khiển nhóm theo nó không hỏng khi một câu được sửa. Một phát hiện là **một** sự kiện với một id, gửi khi xuất hiện lần đầu chứ không phải mỗi lượt phát hiện, nên một đêm dò mật khẩu là một sự cố chứ không phải bốn mươi. Và tỷ lệ lấy mẫu đi kèm mọi thông điệp: traffic66 phát hiện trên dữ liệu lấy mẫu, nên số byte và gói là ước tính, và bộ thu cộng chúng mà không biết điều đó sẽ cho ra con số không ai bảo vệ được.

<a id="10-options-and-data"></a>

## 10. Tùy chọn và dữ liệu

`traffic66 -h` liệt kê tất cả. Các tùy chọn hay dùng nhất:

| Tùy chọn | Mặc định | |
|---|---|---|
| `-data` | `traffic66-data` cạnh chương trình | thư mục dữ liệu |
| `-addr` | `:8066` | giao diện web; `127.0.0.1:8066` để chỉ truy cập từ máy này |
| `-listen` | `sflow=:6343,netflow=:2055,ipfix=:4739` | bộ thu UDP; để trống để tắt |
| `-retention-days` | `7` | số ngày giữ dữ liệu luồng chi tiết; dữ liệu tổng hợp được giữ 180 ngày |
| `-min-free` | `auto` | dung lượng trống giữ lại trên ổ dữ liệu; thấp hơn thì các tệp luồng cũ nhất bị xóa sớm (dữ liệu tổng hợp vẫn giữ); `0` để tắt |
| `-memory` | `0.10` | tỷ lệ RAM dành cho cache cơ sở dữ liệu |
| `-sampling-wait` | `5m` | thời gian bản ghi chờ tỷ lệ lấy mẫu |
| `-capture` | | giao diện cục bộ (dùng được nhiều lần) |
| `-no-dns` | | không tra cứu ngược DNS |

Thư mục dữ liệu chứa `raw/` (dữ liệu chi tiết, mỗi giờ một file),
`traffic66.duckdb` (dữ liệu tổng hợp và bộ đếm), `password`, `inventory.txt`,
`license.json`, logo và các cơ sở dữ liệu của bạn. Sao lưu bằng `traffic66 backup`, khôi phục bằng `traffic66 restore`
(xem §12); nâng cấp bằng cách thay file chương trình.
**Dọn dữ liệu** xóa dữ liệu cũ hơn 7–120 ngày, hoặc xóa toàn bộ.
Việc dọn chỉ xóa dữ liệu luồng: số liệu thanh toán và các mẫu chi phí đường
truyền vẫn được giữ lại.

<a id="licence"></a>

### Giấy phép

Cung cấp theo hai giấy phép chuẩn ([LICENSING.md](../LICENSING.md)): [PolyForm Noncommercial License 1.0.0](../LICENSE.md) cho mục đích phi thương mại (cá nhân, trường học, tổ chức từ thiện, nghiên cứu, cơ quan nhà nước) và [PolyForm Free Trial License 1.0.0](../LICENSE-FREE-TRIAL.md) cho việc doanh nghiệp đánh giá dưới 32 ngày. Mọi mục đích khác, kể cả doanh nghiệp dùng thực tế, cần giấy phép thương mại. Không có tính năng nào bị khóa. Cuối mỗi trang hiển thị mã cài đặt; gửi mã này cho tác giả và đặt file `license.json` nhận được vào thư mục dữ liệu. Liên hệ: <route66traffic66@gmail.com>.

Quản trị viên cũng có thể cài trên trang: **Cài đặt → Đăng ký & mua**, dán nội
dung `license.json` hoặc chọn tệp, rồi bấm **Cài**. Giấy phép được kiểm tra
trước khi ghi; nếu bị từ chối sẽ có lý do.

<a id="11-security-troubleshooting"></a>

**Phiên bản.** Standard bỏ dấu dùng thử, cho phép dùng thực tế, cho 10 tài khoản và mở trang Kiểm tra giao diện, sao lưu lên S3, token API, SNMPv3, cùng việc tra cứu và cập nhật trực tuyến kho IP độc hại. Enterprise thêm các trang Phát hiện, Đường hầm, Hóa đơn và Sổ quản lý, cảnh báo và báo cáo định kỳ, biểu đồ nhúng, logo riêng, xuất syslog và đăng nhập LDAP / AD. MSP thêm tính phí khách hàng và chi phí đường truyền, tài khoản chỉ đọc cho khách hàng và nhãn trắng. Việc thu thập và các con số giống nhau ở mọi phiên bản. Tài khoản cục bộ: 3 khi chưa đăng ký, 10 với Standard, không giới hạn với Enterprise và MSP; tài khoản chỉ đọc và đăng nhập LDAP / AD không được tính. Khi giấy phép hết hạn, sao lưu lên S3 vẫn tiếp tục.

**Nhãn trắng.** Với giấy phép bao gồm tính năng này (MSP, hoặc mua thêm cho giấy phép khác), quản trị viên có thể đặt tên sản phẩm và địa chỉ trợ giúp của khách hàng tại **Đăng ký & mua → Nhãn trắng**. Khi đó mọi người trừ quản trị viên thấy tên này thay cho traffic66 — trên các trang, tiêu đề trình duyệt, biểu đồ nhúng và tên tệp xuất — và không còn thấy phiên bản, giấy phép hay hướng dẫn này. Tên chương trình, tùy chọn, tệp, log và tên chỉ số giữ nguyên.

## 11. Bảo mật và xử lý sự cố

Khi đặt sau reverse proxy, xem [Reverse proxy](#reverse-proxy).

Bản cài mới phục vụ giao diện web qua HTTPS bằng chứng chỉ tự ký do chính
nó tạo. Bản cài đã có giữ nguyên giao thức khi nâng cấp. Dù thế nào, mọi bản
cài, đã đăng ký hay chưa, đều có thể tự phục vụ HTTPS:

```
traffic66 serve -tls                                  # a certificate kept in the data directory
traffic66 serve -tls-cert fullchain.pem -tls-key key.pem   # your own
```

`-tls` tạo một chứng chỉ cho mọi tên mà máy này trả lời, lưu nó trong thư mục
dữ liệu để không đổi giữa các lần khởi động lại, thay nó một tháng trước khi
hết hạn và in dấu vân tay SHA-256 của nó khi khởi động. Không ai tin một chứng
chỉ như vậy, nên trình duyệt sẽ cảnh báo một lần: hãy kiểm tra dấu vân tay,
hoặc tải `https://<host>:8066/tls.crt` và thêm vào các chứng chỉ tin cậy của
bạn. Khóa được ghi chỉ chủ sở hữu đọc được ở nơi điều đó có ý nghĩa; trên
Windows nó riêng tư như thư mục dữ liệu, cũng là thứ bảo vệ tệp mật khẩu bên
cạnh. Đặt một proxy phía trước cũng được, nếu bạn muốn giữ chứng chỉ ở đó: để
giao diện web trên máy này (`-addr 127.0.0.1:8066`) phía sau `caddy reverse-proxy
--from traffic66.example.com --to 127.0.0.1:8066`, hoặc truy cập qua đường hầm
SSH. Điều nên tránh là HTTP thường trên mọi giao diện, vì nó gửi mật khẩu và
cookie phiên qua mạng ở dạng rõ. Chỉ cho phép các cổng UDP từ thiết bị của bạn.
Community SNMP được lưu dạng văn bản rõ; hãy dùng community chỉ đọc.

HTTPS cũng có thể bật ngay trong trang: **Cài đặt → Chứng chỉ SSL**. Chứng chỉ tự ký (tạo tại đây, hiệu lực một năm, tự gia hạn) và chứng chỉ tải lên đều miễn phí ở mọi bản cài; chứng chỉ tự động Let's Encrypt là tính năng đăng ký. Cùng một cổng khi đó trả lời cả HTTP và HTTPS, và HTTP có thể chuyển hướng sang HTTPS. Chứng chỉ tự động cần máy chủ này truy cập được từ internet công cộng: tên miền phải trỏ về nó và cổng 80 cùng 443 phải tới được nó (chuyển tiếp cổng nếu ở sau NAT) — không được thì cơ quan cấp không kiểm tra được tên miền, hãy dùng chứng chỉ tự ký hoặc tải lên. Tắt HTTPS trong trang sẽ xóa chứng chỉ và khóa đã lưu. Khi đã cho cờ `-tls` thì cờ đó thắng và trang chỉ hiển thị chứng chỉ đang dùng. Cài đặt mới bắt đầu với HTTPS và chứng chỉ tự ký; chuyển sang HTTP thuần trong Cài đặt → Chứng chỉ SSL, hoặc khởi động với `-http` để ép HTTP thuần cho lần chạy này. Cài đặt hiện có giữ nguyên cách hiện tại khi nâng cấp.

| Triệu chứng | Cách xử lý |
|---|---|
| "đang chờ tỷ lệ lấy mẫu" | Xuất sampler options, hoặc thêm `unsampled` vào dòng device |
| Thấp hơn bộ đếm | Giao diện không được lấy mẫu, mất gói, hoặc active timeout trên 60 giây |
| Cao hơn bộ đếm | Cùng một lưu lượng bị lấy mẫu trên hai giao diện hoặc hai thiết bị |
| Quên mật khẩu | `traffic66 passwd` trên máy chạy traffic66 |
| `Conflicting lock is held` | Một tiến trình traffic66 khác đang dùng thư mục dữ liệu này |
| `address already in use` | Chọn cổng khác bằng `-addr` hoặc `-listen` |
| Windows báo "Windows đã bảo vệ PC của bạn" | **Thông tin thêm** → **Vẫn chạy** |

<a id="12-install-upgrade-reverse-proxy-monitoring"></a>

## 12. Cài đặt, nâng cấp, reverse proxy, giám sát

Cách kiểm tra tệp tải về, nâng cấp mà không mất dữ liệu, đặt traffic66 sau nginx, Caddy hoặc Traefik, và giám sát nó bằng Prometheus.

<a id="verify-a-download"></a>

### Kiểm tra tệp tải về

Mỗi bản phát hành có tệp `SHA256SUMS`, danh sách phần mềm bên trong (`traffic66-sbom.cdx.json`, CycloneDX) và chứng thực nguồn gốc bản dựng từ GitHub Actions, chứng minh tệp nén được dựng bởi quy trình phát hành của kho này. Trong thư mục chứa các tệp tải về:

```
sha256sum -c SHA256SUMS --ignore-missing          # Linux
shasum -a 256 -c SHA256SUMS --ignore-missing      # macOS
gh attestation verify traffic66-linux-amd64.tar.gz -R route66traffic66-star/traffic66
```

Windows (PowerShell): `Get-FileHash traffic66-windows-amd64.zip` in ra mã băm; nó phải bằng dòng của tệp đó trong `SHA256SUMS`. `gh attestation verify` cần GitHub CLI và là tùy chọn.

<a id="upgrade-and-roll-back"></a>

### Nâng cấp và quay lại

Dừng traffic66, sao lưu thư mục dữ liệu, thay tệp chương trình rồi khởi động lại. Với dịch vụ Linux:

```
systemctl stop traffic66
/opt/traffic66/traffic66 backup -data /opt/traffic66/traffic66-data -out /opt/traffic66/backup-before-upgrade.tar.gz
tar xzf traffic66-linux-amd64.tar.gz && cp traffic66-linux-amd64/traffic66 /opt/traffic66/
systemctl start traffic66
```

**Sao lưu.** Khi traffic66 đã dừng, `traffic66 backup` ghi thư mục dữ liệu thành một `.tar.gz` với SHA-256 cho từng tệp, và đọc lại trước khi giữ. `-no-raw` bỏ qua chi tiết luồng, phần chiếm phần lớn dung lượng; các bản tổng hợp, và vì thế các tổng trước đây cùng số liệu tính cước, vẫn nằm trong cơ sở dữ liệu. `traffic66 restore -check FILE` kiểm tra một bản snapshot bất cứ lúc nào. `traffic66 restore FILE` khôi phục nó vào thư mục dữ liệu mặc định khi thư mục trống (chỉ thêm `-data DIR` cho thư mục tùy chỉnh); với `-force`, thư mục đang có nội dung được dời sang bên, không bao giờ bị xóa. Hãy giữ snapshot trên đĩa hoặc máy khác.

**Sao lưu lên S3 khi đang chạy (Standard, Enterprise, MSP).** Với `-s3-bucket`, traffic66 tự sao lưu lên Amazon S3, hoặc lên kho tương thích S3 với `-s3-endpoint` (hầu hết kho tự vận hành còn cần `-s3-path-style`), mà không dừng: cơ sở dữ liệu được sao chép đúng như tại một thời điểm trong khi việc thu thập vẫn tiếp tục, và bản sao được gửi cùng các tệp nhỏ (người dùng, giấy phép, tính cước, chứng chỉ) thành một `.tar.gz`. Mỗi tệp luồng chỉ gửi một lần; lần sao lưu sau liệt kê các tệp kho đã có thay vì gửi lại, nên sau lần đầu một bản sao lưu gửi cơ sở dữ liệu và những giờ đã đóng kể từ đó. Bản sao cơ sở dữ liệu cần khoảng ngần ấy dung lượng trống trên đĩa dữ liệu trong suốt lần sao lưu, ngoài phần mà cơ chế bảo vệ đĩa giữ trống (`-min-free`); không đủ chỗ thì sao lưu không bắt đầu. Các bản sao lưu được tính từ bản mới nhất trong bucket, nên khởi động lại không làm hoãn bản nào; riêng việc khởi động không tạo bản nào, nên bản quá hạn chờ trọn một `-s3-every` kể từ khi khởi động, và bản thất bại được thử lại sau nửa giờ. Mỗi bản cài cần một thư mục riêng (`-s3-prefix`): sao lưu vào thư mục mà bản sao lưu mới nhất thuộc về bản cài khác sẽ bị từ chối. Thông tin xác thực lấy từ `AWS_ACCESS_KEY_ID` và `AWS_SECRET_ACCESS_KEY` (và `AWS_SESSION_TOKEN` cho thông tin tạm thời). Mặc định mỗi ngày sao lưu một lần và giữ 30 bản mới nhất: `-s3-every` đổi khoảng cách (`0` là không sao lưu), `-s3-keep N` giữ N bản mới nhất (`0` là giữ hết); các bản cũ hơn bị xóa, cùng mọi đối tượng không bản giữ lại nào cần. Tệp luồng trong thư mục lưu trữ chỉ được gửi khi có `-s3-archive`; khi khôi phục chúng được đặt vào thư mục `archive` của thư mục dữ liệu, nơi traffic66 tìm thấy chúng. Một bản sao lưu chứa những gì thư mục dữ liệu chứa, không mã hóa: trong đó có các hash mật khẩu, giấy phép, mật khẩu SMTP và webhook của cảnh báo, và khóa riêng của chứng chỉ HTTPS; hãy dùng bucket chỉ bản cài này đọc được, có mã hóa khi lưu trữ, và endpoint `https://` (với endpoint `http://` thường trên máy khác, lúc khởi động và `traffic66 restore` sẽ cảnh báo rằng bản sao lưu đi qua mạng không mã hóa). `-s3-sse AES256` yêu cầu kho mã hóa mỗi bản sao lưu bằng khóa do kho quản lý, `-s3-sse aws:kms` bằng một khóa KMS (`-s3-sse-kms-key`, hoặc khóa mặc định của tài khoản); không có tùy chọn này thì áp dụng mặc định của bucket, trên Amazon S3 là AES256. Kho tự vận hành sẽ từ chối nếu chưa thiết lập mã hóa. Khi đặt `TRAFFIC66_S3_PASSPHRASE`, traffic66 mã hóa từng bản sao lưu ngay trên máy này trước khi gửi (AES-256-GCM, khóa được tạo từ cụm mật khẩu), nên kho không giữ gì đọc được; chỉ danh sách tệp của bản sao lưu là còn đọc được. Khi một thư mục đã có bản sao lưu mã hóa, bản sao lưu không có cụm mật khẩu hoặc dùng cụm khác sẽ bị từ chối, và `traffic66 restore` cần cùng biến đó. Hãy giữ cụm mật khẩu ở nơi khác ngoài máy này: thiếu nó thì không khôi phục được. Khi bật mã hóa, mọi tệp flow được gửi lại một lần nữa, đã mã hóa. `traffic66 restore -s3-bucket BUCKET -s3-list` liệt kê các bản sao lưu; `traffic66 restore -s3-bucket BUCKET` khôi phục bản mới nhất (`-s3-backup NAME` cho bản khác) vào một thư mục dữ liệu trống, kiểm tra từng tệp theo SHA-256 trước khi đặt bất cứ thứ gì vào chỗ.

Để quay lại phiên bản cũ, dừng traffic66, đặt lại chương trình cũ và khôi phục bản sao lưu. Một phiên bản không bao giờ đoán dữ liệu được ghi theo định dạng mới hơn: nó dừng với thông báo nêu phiên bản đã ghi. Hãy chạy nó với thư mục `-data` khác, hoặc quay lại phiên bản mới hơn. Mỗi lần khởi động đều ghi nhật ký thời điểm dữ liệu được phiên bản khác ghi lần cuối.

Sau khi mất điện hoặc `kill -9`, lần khởi động sau dựng lại các bản tổng hợp của mấy giờ gần nhất từ chi tiết luồng, nên các chế độ xem 24 giờ trở lên không mất gì, và ghi nhật ký việc đó.

<a id="reverse-proxy"></a>

### Reverse proxy

traffic66 từ chối đăng nhập và thay đổi từ một trang có địa chỉ không khớp với địa chỉ traffic66 thấy, để trang web khác không thể hành động dưới danh nghĩa của bạn. Phía sau reverse proxy, hãy để proxy chuyển tiếp tên host của trình duyệt (header `Host`, `X-Forwarded-Host` hoặc `Forwarded`), hoặc cho traffic66 biết địa chỉ công khai của nó:

```
traffic66 serve -addr 127.0.0.1:8066 -public-url https://traffic66.example.com
```

Cổng mặc định (`:443` cho https, `:80` cho http) có thể ghi hoặc bỏ. traffic66 phải nằm ở gốc tên host của nó, không phải dưới một đường dẫn như `/traffic66/`. Khi một yêu cầu bị từ chối vì lý do này, trang đăng nhập và các trang khác sẽ nói rõ, thay vì "sai mật khẩu". Hãy để giao diện web trên máy này (`-addr 127.0.0.1:8066`) để chỉ truy cập được qua proxy.

Đăng nhập thất bại được đếm theo tài khoản và theo địa chỉ client: năm lần thất bại trong một phút khóa riêng tài khoản đó từ riêng địa chỉ đó trong một phút, và không tài khoản nào khác. Khi kết nối trực tiếp, địa chỉ client là địa chỉ mà kết nối xuất phát. Phía sau proxy, mọi kết nối đều đến từ chính proxy, nên hãy nêu proxy bằng `-trusted-proxies` và cho nó chuyển tiếp `X-Forwarded-For`. traffic66 đọc header đó từ cuối, nơi mỗi proxy thêm địa chỉ mà nó được kết nối tới: địa chỉ cuối cùng không phải là một trong các proxy đã nêu là client, nên địa chỉ do chính client tự ghi vào header sẽ không được tin:

```
traffic66 serve -addr 127.0.0.1:8066 -public-url https://traffic66.example.com -trusted-proxies 127.0.0.1
```

Dùng được cả địa chỉ đơn lẫn dải CIDR, phân tách bằng dấu phẩy (`-trusted-proxies 127.0.0.1,10.0.0.0/8`). Không có tùy chọn này, traffic66 không phân biệt được người dùng phía sau proxy: đăng nhập thất bại vào một tài khoản từ bất cứ đâu sau proxy được cộng dồn dưới địa chỉ của proxy, và giới hạn tốc độ của tài khoản chỉ đọc bị mọi người phía sau dùng chung. Chỉ nêu các proxy bạn kiểm soát — header từ một bên tin cậy được tin mà không kiểm tra, nên một bên không thật sự là proxy của bạn có thể nêu bất kỳ địa chỉ client nào. Từ mọi bên khác header bị bỏ qua, vì thế tùy chọn này tắt theo mặc định.

Giao thức cũng được chuyển tiếp như vậy. Proxy kết thúc HTTPS và chuyển tiếp bằng HTTP thường báo điều đó bằng `X-Forwarded-Proto: https`; khi đó traffic66 đánh dấu cookie phiên là Secure, gửi HSTS khi chứng chỉ của nó được tin cậy, và cho yêu cầu đi qua khi HTTPS nghiêm ngặt được bật (Cài đặt → Chứng chỉ SSL). Header đó được tin khi đến từ proxy trên cùng máy (địa chỉ loopback như `127.0.0.1`) và từ các proxy nêu trong `-trusted-proxies`, và không từ bên nào khác. `X-Forwarded-Host` và `Forwarded` chỉ được tin từ chính các proxy đó, và với header liệt kê nhiều giá trị, giá trị cuối cùng có hiệu lực: đó là giá trị do proxy đứng trước traffic66 thêm vào. Vì vậy proxy trên máy khác phải được nêu ở đó.

**nginx** (mặc định `proxy_set_header Host $proxy_host;` gửi địa chỉ nội bộ, nên hãy đặt nó):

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

**Caddy** tự chuyển tiếp tên host và lấy chứng chỉ cho nó:

```
traffic66.example.com {
    reverse_proxy 127.0.0.1:8066
}
```

**Traefik** tự chuyển tiếp tên host (`passHostHeader` bật theo mặc định); cấu hình động cho file provider:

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

<a id="how-much-traffic-it-handles"></a>

### Xử lý được bao nhiêu lưu lượng

Điều quyết định là số bản ghi, không phải tốc độ đường truyền. Một bản ghi là một bản ghi luồng NetFlow hoặc IPFIX, hoặc một mẫu sFlow; cuối trang tổng quan cho biết mỗi giây có bao nhiêu bản ghi đến (**Thu nhận**). Ở các mức sau không mất bản ghi nào:

| Định dạng | Trang web | Bản ghi mỗi giây | Thời gian đo | Số lần lưu trữ hoàn tất (bản ghi) |
|---|---|---|---|---|
| NetFlow v9 | không ai mở trang | 10.000 | 84 phút | 1 (2.768.142) |
| IPFIX | không ai mở trang | 10.000 | 93 phút | 1 (24.458.300) |
| sFlow | không ai mở trang | 10.000 | 92 phút | 1 (20.886.720) |
| NetFlow v9 | ba người liên tục mở trang | 5.000 | 95 phút | 2 (25.811.670) |
| sFlow | ba người liên tục mở trang | 5.000 | 58 phút | 1 (11.574.480) |

Đo vào tháng 1 năm 2027 với NetFlow v9, IPFIX và sFlow cùng các tùy chọn mặc định, trên máy chủ đám mây có 4 vCPU (Intel Xeon, 2,6 GHz), 16 GB bộ nhớ và SSD, với 10 thiết bị gửi dữ liệu. Máy nhỏ hơn xử lý được ít hơn.

- **Lưu trữ:** vài phút sau mỗi giờ tròn, traffic66 lưu trữ các bản ghi của giờ đó; trong lúc đó bản ghi mới vẫn được ghi như thường. Ở 10.000 bản ghi IPFIX mỗi giây, lưu trữ 24.458.300 bản ghi mất 3 phút.
- **Mở trang cũng tốn năng lực:** một trang đọc các bản ghi trong khoảng thời gian của nó, và khi truy vấn kéo dài, bản ghi mới phải chờ trong bộ nhớ. Ở 10.000 bản ghi mỗi giây với ba người liên tục mở trang, cơ sở dữ liệu đã hết bộ nhớ một lần trong 46 phút: traffic66 tự khởi động lại và mất khoảng 50 giây bản ghi.
- **Chưa xác nhận:** lưu trữ trọn một giờ ở 10.000 bản ghi mỗi giây, tức 36.000.000 bản ghi. Lần lưu trữ lớn nhất hoàn tất mà không mất bản ghi nào ở mức đó có 24.458.300. Chưa đo các mức cao hơn.
- **Cách kiểm tra:** **Bị loại bỏ** ở cuối trang tổng quan và `traffic66_records_dropped_total` trong `/metrics` đếm mọi bản ghi mà traffic66 không còn chỗ để nhận. Chừng nào vẫn là 0 thì traffic66 còn theo kịp.
- **Bộ nhớ và đĩa:** nên dành 8 GB bộ nhớ cho traffic66, như `MemoryMax=8G` trong ví dụ dịch vụ Linux. Việc lưu trữ khoảng 40.000.000 bản ghi cần khoảng 6 GB đĩa trống trong vài phút đó. Chi tiết luồng của một ngày chiếm khoảng 32 GB ở 10.000 bản ghi mỗi giây; dữ liệu tổng hợp tính thêm.
- **Quy ra tốc độ đường truyền** (tính toán, không phải đo): số mẫu sFlow mỗi giây bằng số gói mỗi giây chia cho tỷ lệ lấy mẫu. 10.000 mẫu mỗi giây với tỷ lệ 1:4.096 tương đương khoảng 260 Gbit/s khi gói dài 800 byte.

<a id="monitoring"></a>

### Giám sát

`/metrics` cung cấp tình trạng của chính traffic66 theo định dạng Prometheus: bản ghi đã nhận, bị từ chối và bị bỏ, datagram theo từng cổng thu, lỗi ghi và dung lượng đĩa. Giống phần còn lại của giao diện web, nó cần đăng nhập; hãy tạo cho Prometheus một người dùng riêng (`traffic66 passwd -user prometheus`) và điền mật khẩu của nó:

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

<a id="command-line-help"></a>

### Trợ giúp dòng lệnh

`traffic66 help` liệt kê các lệnh; `traffic66 help <command>` hoặc `traffic66 <command> -h` hiển thị tùy chọn của một lệnh kèm ví dụ.

```
traffic66 help
traffic66 help serve
traffic66 help pcap
```
