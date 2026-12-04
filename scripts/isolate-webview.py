from pathlib import Path
p=Path('node_modules/@capacitor/android/capacitor/src/main/java/com/getcapacitor/WebViewLocalServer.java')
s=p.read_text()
# Add isolation headers to every local response at its construction.
import re
starts=list(re.finditer(r'new WebResourceResponse\s*\(',s))
n=len(starts)
for m in reversed(starts):
    depth=1
    j=m.end()
    while depth and j<len(s):
        if s[j]=='(': depth+=1
        elif s[j]==')': depth-=1
        j+=1
    if depth: raise RuntimeError('Unbalanced constructor')
    s=s[:m.start()]+'hsIsolate('+s[m.start():j]+')'+s[j:]
if not n: raise RuntimeError('No WebResourceResponse constructors found')
i=s.rfind('}')
s=s[:i]+'''
    private static WebResourceResponse hsIsolate(WebResourceResponse response) {
        java.util.Map<String,String> headers = new java.util.HashMap<>();
        if (response.getResponseHeaders() != null) headers.putAll(response.getResponseHeaders());
        headers.put("Cross-Origin-Opener-Policy", "same-origin");
        headers.put("Cross-Origin-Embedder-Policy", "require-corp");
        headers.put("Cross-Origin-Resource-Policy", "same-origin");
        response.setResponseHeaders(headers);
        return response;
    }
'''+s[i:]
p.write_text(s)
