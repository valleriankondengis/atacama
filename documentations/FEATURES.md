# Atacama Features

Atacama is a native desktop application designed to provide a fast, lightweight, and professional download management experience. Powered by the full capabilities of Aria2, it maintains a clean, Apple-inspired user interface while delivering robust backend performance.

## Core Capabilities

### Protocol Support

Atacama can download files from virtually any source:

- HTTP / HTTPS
- FTP / SFTP
- Torrent (Magnet Links & `.torrent` files)
- Metalink

### Download Engine Features

Powered by the embedded Aria2 engine, Atacama supports:

- **Segmented Downloading:** Splitting files into multiple chunks for faster download speeds, including selective downloads in multi-file torrents/Metalinks.
- **Multi-Source Downloading:** Downloading a single file from multiple mirrors simultaneously (e.g., HTTP and Torrent simultaneously, uploading HTTP data to the Torrent swarm).
- **Parallel Downloads:** Downloading multiple distinct files at once.
- **Metalink Support:** Full support for Metalink version 3.0 and version 4 (RFC 5854), including Chunk checksum validation.
- **Resume & Retry:** Seamless continuation of broken or paused downloads.
- **Bandwidth Management:** Granular speed throttling for both upload and download.

### Torrent Specifics

- **Extensions:** Fast extension, DHT, Peer Exchange (PEX), MSE/PSE, Multi-Tracker, and UDP tracker support.
- **Local Peer Discovery (LPD):** Finding peers on the local network.
- **Web Seeding:** Integrating standard HTTP servers into swarms with pipelined piece-size requests.
- **Directory Management:** Complete ability to rename or change the directory structure of Torrent downloads.

### Network & Advanced Features

- **HTTP/1.1 Implementation:** Full support for HTTP gzip, deflate content encoding, and Chunked transfer encoding.
- **Proxies & Authentication:** HTTP(S)/FTP/SFTP through HTTP Proxy, HTTP BASIC authentication, Proxy authentication, and well-known environment variables (`http_proxy`, `all_proxy`, etc).
- **Security:** Verify peer using CA certificates, Client certificate authentication in HTTPS.
- **Secure Cookie Management:** Load/Save Cookies natively using an isolated sandbox approach to prevent browser locking and protect user privacy. Includes a one-click persistent deletion feature.
- **Advanced Networking:** Custom HTTP Headers, Persistent Connections, and IPv6 support with Happy Eyeballs.
- **Optimization:** Disk cache to reduce heavy disk activity.

## User Interface Features

- **Downloads Dashboard:** Real-time active task tracking showing progress, speed, ETA, and connected hosts.
- **Finished Dashboard:** Historical tracking of completed and failed downloads.
- **Info Card:** Deep dive into specific tasks, exposing raw GIDs, hash info, and tracker statuses.
- **Smart Deletion:** Files deleted from within the app are moved to the OS Recycle Bin, preventing accidental permanent data loss.
- **Plugin UI Injection:** Native support for plugins to render custom full-page dashboards (`Plugin Pages`) via dynamic SvelteKit routing, or overlay specific configurations via `Settings Modals`.
