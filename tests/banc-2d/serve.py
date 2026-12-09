import http.server, socketserver, os
AQUI=os.path.dirname(os.path.abspath(__file__)); PUBLIC=os.path.join(AQUI,'..','..','public')
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, p):
        p=p.split('?')[0]
        f=AQUI+p
        if p=='/' : f=AQUI+'/index.html'
        if os.path.isfile(f): return f
        return PUBLIC+p
    def log_message(self,*a): pass
socketserver.TCPServer.allow_reuse_address=True
socketserver.ThreadingTCPServer(('',8771),H).serve_forever()
