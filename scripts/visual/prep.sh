rm -rf /tmp/shot/site/* && cp "${REPO:?set REPO to the repository folder}"/dist/* /tmp/shot/site/ && cp /tmp/shot/fonts/* /tmp/shot/site/ && \
python3 -c "
import re
p='/tmp/shot/site/index.html';s=open(p).read()
s=re.sub(r'<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com[^\"]*\">','<link rel=\"stylesheet\" href=\"local.css\">',s)
s=s.replace('<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">','')
open(p,'w').write(s)"
