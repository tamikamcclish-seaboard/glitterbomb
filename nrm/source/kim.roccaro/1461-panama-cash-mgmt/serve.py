import http.server
import json
import os
import re

PROJECTS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'projects')

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

    def do_GET(self):
        # API: list project IDs that have data files in projects/
        if self.path == '/api/project-pages':
            project_ids = []
            if os.path.isdir(PROJECTS_DIR):
                for f in sorted(os.listdir(PROJECTS_DIR)):
                    if f.endswith('.json') and re.match(r'^[\w.\-]+\.json$', f):
                        pid = f[:-5]  # strip .json
                        project_ids.append(pid)
            body = json.dumps(project_ids).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        # Default: serve static files
        super().do_GET()

http.server.HTTPServer(('', 8080), NoCacheHandler).serve_forever()
