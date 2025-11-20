from pathlib import Path
path = Path('src/App.jsx')
text = path.read_text(encoding='utf-8')
if text.startswith('\ufeff'):
    prefix = '\ufeff'
    body = text.lstrip('\ufeff')
else:
    prefix = ''
    body = text
needle = 'import React, { useEffect, useState } from "react";\r\n'
if not body.startswith(needle):
    raise SystemExit('needle not at start')
insert = 'import React, { useEffect, useState } from "react";\r\nimport { motion } from "framer-motion";\r\nimport {\r\n  Play,\r\n  BookOpen,\r\n  Database,\r\n  Layers3,\r\n  CheckCircle2,\r\n  XCircle,\r\n  CircleHelp,\r\n} from "lucide-react";\r\n'
body = body.replace(needle, insert, 1)
path.write_text(prefix + body, encoding='utf-8')
