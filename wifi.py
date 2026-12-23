"""Sajikan hanya demo berisi data simulasi di jaringan lokal Mac."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from ipaddress import ip_address, IPv4Network
import subprocess
from urllib.parse import urlsplit

PAGE = Path(__file__).with_name("AXCN-Offline.html").read_bytes()

class Demo(BaseHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path not in ('/', '/index.html', '/AXCN-Offline.html'):
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(PAGE)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(PAGE)

def local_ip():
    for i in range(10):
        found = subprocess.run(['/usr/sbin/ipconfig','getifaddr','en'+str(i)],
                               text=True,capture_output=True).stdout.strip()
        if found and any(ip_address(found) in IPv4Network(net) for net in
                         ('192.168.0.0/16','10.0.0.0/8','172.16.0.0/12')):
            return found
    raise SystemExit('Hubungkan Mac ke Wi-Fi lokal lalu coba lagi.')

if __name__ == '__main__':
    with ThreadingHTTPServer((local_ip(),0), Demo) as server:
        print('Buka di browser HP pada Wi-Fi yang sama: http://%s:%d/' % server.server_address,flush=True)
        print('Hanya demo yang dibagikan. Tekan Control+C untuk berhenti.')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
