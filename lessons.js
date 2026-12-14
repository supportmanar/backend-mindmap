(function(){
const KEY='Backend Engineering/0 Foundations/Networking basics';
const CSS=`
.lesson{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px 26px;margin-bottom:26px;line-height:1.65;color:#d5daee}
.lesson h3{margin:34px 0 8px;font-size:21px;color:#fff;padding-top:6px;border-top:1px solid #222b50}
.lesson h3:first-of-type{border-top:0;margin-top:18px}
.lesson h4{margin:18px 0 6px;color:#4cc9f0;font-size:15px}
.lesson p{margin:8px 0}
.lesson code{background:#0b1020;border:1px solid #222b50;border-radius:5px;padding:1px 6px;font-size:.9em;color:#ffd166}
.lesson pre{background:#080c1a;border:1px solid #222b50;border-radius:10px;padding:14px 16px;overflow:auto;font-size:12.5px;line-height:1.45;color:#c9f0ff;margin:12px 0}
.lesson pre.diagram{color:#80ed99}
.lesson .tbl{overflow:auto;margin:12px 0}
.lesson table{border-collapse:collapse;width:100%;font-size:13.5px}
.lesson th,.lesson td{border:1px solid #222b50;padding:7px 10px;text-align:left;vertical-align:top}
.lesson th{background:#1a2347;color:#fff}
.lesson .tip{border-left:4px solid #ffd166;background:#1c1f33;padding:10px 14px;border-radius:0 8px 8px 0;margin:12px 0}
.lesson .warn{border-left:4px solid #f72585;background:#2a1830;padding:10px 14px;border-radius:0 8px 8px 0;margin:12px 0}
.lesson .toc{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 4px}
.lesson .toc button{background:#1a2347;border:1px solid var(--line);border-radius:16px;padding:4px 12px}
.lesson ul,.lesson ol{padding-left:22px}
`;
const HTML=`
<p><b>Goal:</b> understand what happens between a client and your backend, well enough to design APIs, debug production, and read cloud/infra docs without guessing. Read top to bottom once, then use it as a reference.</p>
<div class='toc'>
<button data-t='n-big'>1 Big picture</button><button data-t='n-layers'>2 Layers</button><button data-t='n-ip'>3 IP &amp; subnets</button><button data-t='n-ports'>4 Ports &amp; sockets</button><button data-t='n-tcp'>5 TCP vs UDP</button><button data-t='n-dns'>6 DNS</button><button data-t='n-http'>7 HTTP</button><button data-t='n-tls'>8 TLS / HTTPS</button><button data-t='n-infra'>9 NAT, proxies, LBs</button><button data-t='n-lat'>10 Latency</button><button data-t='n-tools'>11 Tools</button><button data-t='n-debug'>12 Debugging</button><button data-t='n-practice'>13 Practice</button>
</div>

<h3 id='n-big'>1. The big picture: what happens when you open a URL</h3>
<pre class='diagram'>
 You type  https://shop.example.com/cart

  Browser                                   DNS resolver
     |  1. DNS: where is shop.example.com?        |
     |------------------------------------------&gt;|
     |&lt;------------------------ 93.184.216.34 -----|
     |
     |  2. TCP handshake  (SYN, SYN-ACK, ACK)  ----+
     |  3. TLS handshake  (certificate, keys)  ----+--&gt;  Server :443
     |  4. HTTP request   GET /cart            ----+
     |                                              |  5. app code, cache, DB
     |&lt;--- 6. HTTP response  200 OK + HTML/JSON -----+
  Browser renders the page
</pre>
<p>Every backend request is these same steps. Steps 1 to 3 are <i>connection setup</i>. Browsers and HTTP clients reuse connections (keep-alive) so later requests skip them.</p>

<h3 id='n-layers'>2. Layers: how data is wrapped</h3>
<p>Networks are built in layers. Each layer only talks to the same layer on the other side and wraps the data from the layer above (<b>encapsulation</b>).</p>
<div class='tbl'><table>
<tr><th>TCP/IP layer</th><th>OSI layers</th><th>Examples</th><th>Data unit</th></tr>
<tr><td>Application</td><td>7, 6, 5</td><td>HTTP, DNS, SSH, SMTP, TLS</td><td>message</td></tr>
<tr><td>Transport</td><td>4</td><td>TCP, UDP, QUIC</td><td>segment / datagram</td></tr>
<tr><td>Internet</td><td>3</td><td>IP (v4/v6), ICMP</td><td>packet</td></tr>
<tr><td>Link</td><td>2, 1</td><td>Ethernet, Wi-Fi, ARP</td><td>frame</td></tr>
</table></div>
<pre class='diagram'>
HTTP message :                       [ GET /cart ...           ]
+ TCP header :                  [TCP | GET /cart ...           ]   segment
+ IP header  :             [IP  | TCP | GET /cart ...           ]   packet
+ Ethernet   :      [Eth | IP  | TCP | GET /cart ...      | FCS ]   frame
</pre>
<div class='tip'><b>Why it matters:</b> when people say 'L4 load balancer' or 'L7 proxy', they mean it routes by TCP/IP info (L4) or by HTTP content such as path and headers (L7).</div>

<h3 id='n-ip'>3. IP addresses, CIDR and subnets (IPv4 / IPv6)</h3>
<h4>IPv4</h4>
<p>32 bits written as four numbers 0 to 255, for example <code>192.168.1.20</code>. About 4.3 billion addresses exist, which is why NAT (section 9) and IPv6 exist.</p>
<h4>CIDR notation</h4>
<p><code>10.0.1.0/24</code> means the first 24 bits are the network and the remaining 8 bits identify hosts. Hosts in one subnet reach each other directly. Anything else goes through a gateway (router).</p>
<div class='tbl'><table>
<tr><th>CIDR</th><th>Netmask</th><th>Addresses</th><th>Usable hosts*</th><th>Typical use</th></tr>
<tr><td>/8</td><td>255.0.0.0</td><td>16,777,216</td><td>16,777,214</td><td>huge private network</td></tr>
<tr><td>/16</td><td>255.255.0.0</td><td>65,536</td><td>65,534</td><td>a whole VPC</td></tr>
<tr><td>/24</td><td>255.255.255.0</td><td>256</td><td>254</td><td>one subnet</td></tr>
<tr><td>/28</td><td>255.255.255.240</td><td>16</td><td>14</td><td>small subnet</td></tr>
<tr><td>/32</td><td>255.255.255.255</td><td>1</td><td>1</td><td>exactly one host</td></tr>
</table></div>
<p>*Classic rule: minus the network and broadcast addresses. Formula: addresses = 2<sup>(32 - prefix)</sup>. AWS reserves 5 addresses in every subnet, so a /28 gives 11 usable there.</p>
<h4>Special ranges to memorise</h4>
<div class='tbl'><table>
<tr><th>Range</th><th>Meaning</th></tr>
<tr><td><code>10.0.0.0/8</code>, <code>172.16.0.0/12</code>, <code>192.168.0.0/16</code></td><td>Private, not routable on the public internet (RFC 1918)</td></tr>
<tr><td><code>127.0.0.0/8</code> (<code>localhost</code>)</td><td>Loopback: traffic never leaves the machine</td></tr>
<tr><td><code>169.254.0.0/16</code></td><td>Link-local, often means DHCP failed (cloud metadata uses 169.254.169.254)</td></tr>
<tr><td><code>0.0.0.0</code></td><td>As a bind address: every network interface</td></tr>
</table></div>
<h4>Example: planning a VPC</h4>
<pre>
VPC            10.0.0.0/16     (65,536 addresses)
  public-a     10.0.1.0/24     load balancer, NAT gateway
  public-b     10.0.2.0/24
  private-a    10.0.11.0/24    app servers
  private-b    10.0.12.0/24
  data-a       10.0.21.0/24    databases (no internet route)
</pre>
<h4>IPv6</h4>
<p>128 bits in hex groups, for example <code>2001:db8:85a3::8a2e:370:7334</code>. A run of zero groups can be replaced once by <code>::</code>. Loopback is <code>::1</code>, link-local is <code>fe80::/10</code>, and <code>2001:db8::/32</code> is reserved for documentation. IPv6 has so many addresses that NAT is normally not needed. Typical subnet size is /64. Make sure your servers listen on IPv6 if clients use it (<code>::</code> is the 'all interfaces' address).</p>

<h3 id='n-ports'>4. Ports and sockets</h3>
<p>An IP address finds a machine. A <b>port</b> (0 to 65535) finds the program on it. A connection is identified by five values:</p>
<pre>
(protocol, source IP, source port, destination IP, destination port)
( TCP,     192.168.1.20, 52144,    93.184.216.34, 443 )
            ^ client, random 'ephemeral' port   ^ server, well-known port
</pre>
<div class='tbl'><table>
<tr><th>Port</th><th>Service</th><th>Port</th><th>Service</th></tr>
<tr><td>22</td><td>SSH / SFTP</td><td>5432</td><td>PostgreSQL</td></tr>
<tr><td>25 / 587</td><td>SMTP (server / submission)</td><td>3306</td><td>MySQL / MariaDB</td></tr>
<tr><td>53</td><td>DNS (UDP and TCP)</td><td>6379</td><td>Redis</td></tr>
<tr><td>80</td><td>HTTP</td><td>27017</td><td>MongoDB</td></tr>
<tr><td>443</td><td>HTTPS (and HTTP/3 over UDP)</td><td>5672</td><td>RabbitMQ (AMQP)</td></tr>
<tr><td>143 / 993</td><td>IMAP / IMAPS</td><td>9092</td><td>Kafka</td></tr>
<tr><td>110 / 995</td><td>POP3 / POP3S</td><td>8080, 3000, 8000</td><td>common dev ports</td></tr>
</table></div>
<div class='warn'><b>Classic bug:</b> a server bound to <code>127.0.0.1:8080</code> is reachable only from the same machine. In Docker, a VM or the cloud you need <code>0.0.0.0:8080</code> (for example Spring Boot <code>server.address=0.0.0.0</code>, uvicorn <code>--host 0.0.0.0</code>). Ports below 1024 need elevated privileges on Linux.</div>

<h3 id='n-tcp'>5. TCP vs UDP (and QUIC)</h3>
<p>TCP gives you a reliable, ordered byte stream. UDP sends independent datagrams with no delivery guarantee.</p>
<pre class='diagram'>
TCP three-way handshake                 Closing
 Client                Server            Client          Server
   | ---- SYN ---------&gt; |                 | ---- FIN ----&gt; |
   | &lt;--- SYN-ACK ------ |                 | &lt;--- ACK ---- |
   | ---- ACK ---------&gt; |                 | &lt;--- FIN ---- |
   |   connection open    |                 | ---- ACK ----&gt; |
   | ==== data both ways =|
</pre>
<div class='tbl'><table>
<tr><th></th><th>TCP</th><th>UDP</th></tr>
<tr><td>Connection</td><td>Handshake first</td><td>None</td></tr>
<tr><td>Delivery</td><td>Acknowledged, retransmitted, in order</td><td>Best effort, may be lost or reordered</td></tr>
<tr><td>Extras</td><td>Flow control, congestion control</td><td>None (app handles it)</td></tr>
<tr><td>Overhead / latency</td><td>Higher</td><td>Lower</td></tr>
<tr><td>Used by</td><td>HTTP/1.1, HTTP/2, databases, SSH, SMTP</td><td>DNS queries, VoIP, games, streaming, QUIC / HTTP/3</td></tr>
</table></div>
<p><b>HTTP/3 and QUIC:</b> QUIC is a transport built on UDP that adds reliability, TLS 1.3 and independent streams. One lost packet no longer stalls every request on the connection (head-of-line blocking), and connection setup takes fewer round trips.</p>
<p><b>Backend implications:</b> TCP connections are expensive to open, so use connection pools (database, HTTP clients). Set timeouts everywhere: connect timeout, read timeout and overall timeout. A peer that disappears silently can otherwise hang a thread for a very long time.</p>

<h3 id='n-dns'>6. DNS: names to addresses</h3>
<pre class='diagram'>
Browser cache -&gt; OS cache -&gt; Recursive resolver (ISP / 1.1.1.1 / 8.8.8.8)
                                   |  cache miss
                                   v
   1. Root servers      : 'who runs .com?'          -&gt; TLD servers
   2. .com TLD servers  : 'who runs example.com?'   -&gt; authoritative NS
   3. Authoritative NS  : 'A record for shop?'      -&gt; 93.184.216.34  (TTL 300)
                                   |
                    answer cached for TTL seconds
</pre>
<div class='tbl'><table>
<tr><th>Record</th><th>Purpose</th><th>Example</th></tr>
<tr><td>A</td><td>Name to IPv4</td><td>shop.example.com. A 93.184.216.34</td></tr>
<tr><td>AAAA</td><td>Name to IPv6</td><td>shop.example.com. AAAA 2001:db8::10</td></tr>
<tr><td>CNAME</td><td>Alias to another name</td><td>www CNAME shop.example.com.</td></tr>
<tr><td>MX</td><td>Mail servers (with priority)</td><td>example.com. MX 10 mail.example.com.</td></tr>
<tr><td>TXT</td><td>Free text: SPF, domain verification</td><td>v=spf1 include:_spf.google.com ~all</td></tr>
<tr><td>NS</td><td>Which servers are authoritative</td><td>example.com. NS ns1.dnsprovider.com.</td></tr>
</table></div>
<ul>
<li><b>TTL</b> is how long answers may be cached. Lower the TTL <i>before</i> a migration, and expect old answers to linger until it expires ('propagation' is mostly cache expiry).</li>
<li>A CNAME cannot coexist with other records at the zone apex (<code>example.com</code> itself). Providers offer ALIAS/ANAME records for that.</li>
<li>DNS usually runs over UDP/53, falling back to TCP for large answers. DNS-over-HTTPS uses 443.</li>
<li>DNS-based load balancing and failover (Route 53, health checks) work by changing answers, so they are only as fast as the TTL.</li>
</ul>
<pre>
$ dig +short shop.example.com
93.184.216.34

$ dig shop.example.com A +noall +answer
shop.example.com.   300   IN   A   93.184.216.34

$ dig example.com MX +short
10 mail.example.com.
</pre>

<h3 id='n-http'>7. HTTP: the language of web backends</h3>
<h4>A request and a response</h4>
<pre>
POST /api/orders HTTP/1.1
Host: shop.example.com
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json
Content-Length: 38

{&quot;productId&quot;: 42, &quot;quantity&quot;: 2}

----------------------------------------
HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/orders/981

{&quot;id&quot;: 981, &quot;status&quot;: &quot;PENDING&quot;}
</pre>
<p>Structure: <b>start line</b> (method + path, or status), <b>headers</b>, blank line, optional <b>body</b>. HTTP is <b>stateless</b>: each request stands alone, so state is carried by cookies, tokens or a server-side session.</p>
<h4>Methods (RFC 9110)</h4>
<p><i>Safe</i> means read-only intent. <i>Idempotent</i> means repeating the same request has the same effect as sending it once. This decides what clients and proxies may automatically retry.</p>
<div class='tbl'><table>
<tr><th>Method</th><th>Typical use</th><th>Safe</th><th>Idempotent</th></tr>
<tr><td>GET</td><td>Read a resource</td><td>yes</td><td>yes</td></tr>
<tr><td>HEAD</td><td>Headers only (like GET)</td><td>yes</td><td>yes</td></tr>
<tr><td>OPTIONS</td><td>Allowed methods, CORS preflight</td><td>yes</td><td>yes</td></tr>
<tr><td>POST</td><td>Create / run an action</td><td>no</td><td>no</td></tr>
<tr><td>PUT</td><td>Replace a resource</td><td>no</td><td>yes</td></tr>
<tr><td>PATCH</td><td>Partial update (RFC 5789)</td><td>no</td><td>not guaranteed</td></tr>
<tr><td>DELETE</td><td>Remove a resource</td><td>no</td><td>yes</td></tr>
</table></div>
<div class='tip'>Idempotency is a promise your <i>implementation</i> must keep. For payment-like POSTs, accept a client-sent <code>Idempotency-Key</code> header (an industry convention, not a standard) so retries cannot charge twice.</div>
<h4>Status codes</h4>
<div class='tbl'><table>
<tr><th>Class</th><th>Meaning</th><th>Common codes</th></tr>
<tr><td>1xx</td><td>Informational</td><td>101 Switching Protocols (WebSocket upgrade)</td></tr>
<tr><td>2xx</td><td>Success</td><td>200 OK, 201 Created, 202 Accepted, 204 No Content</td></tr>
<tr><td>3xx</td><td>Redirect / cache</td><td>301 Moved, 302 Found, 304 Not Modified</td></tr>
<tr><td>4xx</td><td>Client error</td><td>400 Bad Request, 401 Unauthenticated, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable, 429 Too Many Requests</td></tr>
<tr><td>5xx</td><td>Server error</td><td>500 Internal Error, 502 Bad Gateway, 503 Unavailable, 504 Gateway Timeout</td></tr>
</table></div>
<h4>Headers you will meet constantly</h4>
<ul>
<li><code>Content-Type</code> / <code>Accept</code>: format of body / formats the client wants.</li>
<li><code>Authorization</code>, <code>Cookie</code> / <code>Set-Cookie</code>: identity.</li>
<li><code>Cache-Control</code>, <code>ETag</code>, <code>If-None-Match</code>: caching and conditional requests (304).</li>
<li><code>Host</code>: lets one IP serve many sites. <code>X-Forwarded-For</code> / <code>Forwarded</code>: original client IP behind a proxy.</li>
<li><code>Origin</code> and <code>Access-Control-*</code>: CORS. A browser-only rule that asks the server for permission before cross-origin JavaScript can read a response. It is not a security control against non-browser clients.</li>
</ul>
<h4>HTTP versions</h4>
<div class='tbl'><table>
<tr><th>Version</th><th>Transport</th><th>Key idea</th></tr>
<tr><td>HTTP/1.1</td><td>TCP</td><td>Text protocol, keep-alive, one request at a time per connection</td></tr>
<tr><td>HTTP/2</td><td>TCP + TLS</td><td>Binary, many parallel streams on one connection, header compression</td></tr>
<tr><td>HTTP/3</td><td>QUIC (UDP)</td><td>Independent streams, faster setup, survives network changes</td></tr>
</table></div>
<p>Methods, status codes and headers are the same across versions, so your application code rarely changes.</p>

<h3 id='n-tls'>8. TLS and HTTPS</h3>
<p>TLS gives you <b>encryption</b> (nobody can read it), <b>integrity</b> (nobody can alter it) and <b>authentication</b> (the server is who it claims). HTTPS is HTTP inside TLS.</p>
<pre class='diagram'>
TLS 1.3 handshake (1 round trip)
 Client                                          Server
   | ClientHello: versions, ciphers, key share,    |
   |              SNI (host name), ALPN (h2/http1) |
   | --------------------------------------------&gt; |
   |        ServerHello: chosen cipher, key share  |
   |        --- everything below is encrypted ---  |
   |        Certificate + signature + Finished     |
   | &lt;-------------------------------------------- |
   | Finished                                      |
   | --------------------------------------------&gt; |
   | ======= encrypted HTTP request / response =====|
</pre>
<p>TLS 1.2 needs two round trips for a full handshake, TLS 1.3 needs one, and TLS 1.3 can resume a returning connection with 0-RTT early data. 0-RTT data can be replayed by an attacker, so allow it only for safe, repeatable requests.</p>
<h4>Certificates and trust</h4>
<pre class='diagram'>
Root CA (in your OS / browser trust store)
   signs -&gt;  Intermediate CA
                 signs -&gt;  Leaf certificate for shop.example.com

Client checks: chain leads to a trusted root + name matches + not expired + not revoked
</pre>
<ul>
<li>Free automated certificates come from Let's Encrypt (ACME). Renewal automation matters more than the price.</li>
<li><b>SNI</b> lets one IP present the right certificate per host name.</li>
<li><b>TLS termination</b>: a load balancer or reverse proxy decrypts traffic and forwards plain HTTP inside your private network. Re-encrypt to the backend if your threat model requires it.</li>
<li><b>mTLS</b>: the client also presents a certificate. Common between internal services.</li>
<li><b>HSTS</b> header tells browsers to always use HTTPS for your domain.</li>
</ul>

<h3 id='n-infra'>9. NAT, firewalls, proxies and load balancers</h3>
<pre class='diagram'>
               NAT: many private hosts share one public IP
 Laptop 192.168.1.20  --\
 Phone  192.168.1.21  ----&gt; Router 192.168.1.1 / public 203.0.113.7 ----&gt; Internet
                            table: 192.168.1.20:52144 &lt;-&gt; 203.0.113.7:40001

          Reverse proxy / load balancer
 Clients --&gt; [ NGINX / ALB ] --+--&gt; app-1 :8080
  (HTTPS)     TLS, routing,     +--&gt; app-2 :8080   health checks remove
              rate limits       +--&gt; app-3 :8080   a failing instance
</pre>
<ul>
<li><b>NAT:</b> why private servers can reach the internet (via a NAT gateway) but cannot be reached from it.</li>
<li><b>Firewalls / security groups:</b> allow-lists by protocol, port and source. Default deny, then open only what is needed (443 public, 5432 only from the app subnet).</li>
<li><b>Forward proxy</b> sits in front of clients. <b>Reverse proxy</b> sits in front of servers (NGINX, HAProxy, Envoy, cloud load balancers).</li>
<li><b>L4 vs L7 load balancing:</b> L4 balances TCP connections fast. L7 understands HTTP, so it can route <code>/api</code> and <code>/static</code> differently, terminate TLS and add headers.</li>
<li>Behind a proxy, the TCP peer address is the proxy. Read the client IP from <code>X-Forwarded-For</code> and trust it only from known proxies.</li>
<li><b>CDN:</b> caches content at edge locations close to users and absorbs traffic spikes.</li>
</ul>

<h3 id='n-lat'>10. Latency, bandwidth and round trips</h3>
<p><b>Bandwidth</b> is how much per second. <b>Latency</b> is how long one trip takes (RTT = round trip time). Most API slowness is latency multiplied by the number of round trips, not bandwidth.</p>
<pre>
Cold HTTPS request over TCP + TLS 1.3, RTT = 100 ms (e.g. across an ocean):
  DNS lookup        ~1 RTT (if not cached)
  TCP handshake      1 RTT
  TLS 1.3 handshake  1 RTT
  HTTP request       1 RTT  -&gt; first byte of the response
  =&gt; about 300 ms before data arrives (400 ms with an uncached DNS lookup)
  Reused connection  =&gt; about 100 ms
</pre>
<p>Rules of thumb: same data centre is well under 1 ms, same region a few ms, cross-continent roughly 100 to 200 ms. So: reuse connections, put servers near users or use a CDN, avoid chatty sequences of calls (batch or use one richer endpoint), and keep services that talk a lot in the same region.</p>

<h3 id='n-tools'>11. Tools you should know</h3>
<div class='tbl'><table>
<tr><th>Task</th><th>Command</th></tr>
<tr><td>Is the host reachable? (ICMP)</td><td><code>ping example.com</code></td></tr>
<tr><td>Where does the path go / break?</td><td><code>traceroute example.com</code> (Windows: <code>tracert</code>)</td></tr>
<tr><td>DNS answers</td><td><code>dig example.com A +short</code>, <code>nslookup example.com</code></td></tr>
<tr><td>Full HTTP exchange</td><td><code>curl -v https://example.com/</code></td></tr>
<tr><td>Only headers</td><td><code>curl -I https://example.com/</code></td></tr>
<tr><td>Timing breakdown</td><td><code>curl -o /dev/null -s -w 'dns %{time_namelookup} tcp %{time_connect} tls %{time_appconnect} ttfb %{time_starttransfer}\\n' https://example.com/</code></td></tr>
<tr><td>Pin a name to an IP (test before DNS change)</td><td><code>curl --resolve example.com:443:203.0.113.7 https://example.com/</code></td></tr>
<tr><td>What is listening on which port?</td><td><code>ss -tlnp</code> (Linux), <code>lsof -i :8080</code> (macOS)</td></tr>
<tr><td>Is a TCP port open?</td><td><code>nc -vz host 5432</code></td></tr>
<tr><td>Inspect a certificate</td><td><code>openssl s_client -connect example.com:443 -servername example.com</code></td></tr>
<tr><td>See raw packets</td><td><code>tcpdump -i any port 443</code> or Wireshark</td></tr>
</table></div>

<h3 id='n-debug'>12. Debugging: symptom to likely cause</h3>
<div class='tbl'><table>
<tr><th>Symptom</th><th>Usually means</th><th>Check</th></tr>
<tr><td>Could not resolve host</td><td>DNS problem or typo</td><td><code>dig</code>, resolver settings, record exists?</td></tr>
<tr><td>Connection refused</td><td>Host reachable, nothing listening on that port</td><td>Service running? Right port? Bound to 127.0.0.1 only?</td></tr>
<tr><td>Connection timed out</td><td>Packets dropped: firewall, security group, wrong route</td><td>Security group / NACL, route table, <code>nc -vz</code></td></tr>
<tr><td>Certificate error (expired, name mismatch, unknown CA)</td><td>TLS trust or config problem</td><td><code>openssl s_client</code>, cert dates, SAN names, chain</td></tr>
<tr><td>502 Bad Gateway</td><td>Proxy got an invalid or no reply from your app</td><td>App crashed? Wrong upstream port?</td></tr>
<tr><td>504 Gateway Timeout</td><td>App too slow for the proxy timeout</td><td>Slow queries, proxy and app timeouts</td></tr>
<tr><td>Works locally, not from another machine or container</td><td>Bound to localhost, or blocked by firewall</td><td>Bind <code>0.0.0.0</code>, published ports, security group</td></tr>
<tr><td>Intermittent failures after a deploy or DNS change</td><td>Old DNS cache or connections to old instances</td><td>TTL, connection draining, keep-alive settings</td></tr>
</table></div>

<h3 id='n-practice'>13. Practice</h3>
<ol>
<li>Run <code>curl -v https://example.com</code> and point to the DNS, TCP, TLS and HTTP stages in the output.</li>
<li>Use the curl timing command from section 11 on three sites. Which stage dominates for each?</li>
<li>Start a local server on port 8000 bound to <code>127.0.0.1</code>, then rebind it to <code>0.0.0.0</code>. Reach it from your phone on the same Wi-Fi to see the difference.</li>
<li>Split <code>10.0.0.0/16</code> into four /24 subnets and write the first and last address of each.</li>
<li>Explain out loud what happens from typing a URL to seeing the page, mentioning DNS, TCP, TLS and HTTP and where a load balancer sits.</li>
<li>Why is retrying a failed <code>POST /payments</code> dangerous, and what design makes it safe?</li>
</ol>
<p>When you are comfortable with these, tick the checklist below and move on to Spring Boot.</p>
`;
const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
const app=document.getElementById('app');
function inject(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(h!==KEY&&h.indexOf(KEY+'/')!==0)return;
  if(app.querySelector('.lesson'))return;
  const hero=app.querySelector('.hero');if(!hero)return;
  const a=document.createElement('article');a.className='lesson';a.innerHTML=HTML;hero.after(a);
  a.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>document.getElementById(b.dataset.t).scrollIntoView({behavior:'smooth',block:'start'}));
  const f=app.querySelector('.flash');if(f)f.scrollIntoView({block:'center'});
}
new MutationObserver(inject).observe(app,{childList:true});
inject();
})();
