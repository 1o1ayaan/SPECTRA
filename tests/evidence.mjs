import { chromium } from 'playwright'
import { seed } from '../src/services/seed.js'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1050, height: 620 } })
const a = seed().db.assessments[0]
await page.setContent(`<!doctype html><style>
*{box-sizing:border-box}body{margin:0;font:16px 'Segoe UI',sans-serif;background:#f5f7fa;color:#222f44}
header{background:#173154;color:white;display:flex;justify-content:space-between;align-items:center;padding:20px 42px}header b{letter-spacing:1px}main{padding:26px 42px}h1{font-size:26px;margin:0}p{color:#657180}table{margin-top:28px;background:white;width:100%;border-collapse:collapse;text-align:left}th,td{padding:17px 14px;border-bottom:1px solid #dae1e9}th{background:#e6ebf1;color:#536379;text-transform:uppercase;font-size:13px;letter-spacing:1px}span{color:#14694e}footer{padding:0 42px;font-size:14px;color:#536379}
</style><header><b>ATLAS CLOUD</b> Governance &nbsp; / &nbsp; Control register</header><main><h1>External surface review</h1><p>Review batch ASM-1040 &nbsp; · &nbsp; 5 items</p><table><thead><tr><th>Control</th><th>Review item</th><th>Service</th><th>State</th></tr></thead><tbody>${a.findings.map((f, i) => '<tr><td>CR-' + (100 + i) + '</td><td>' + f.name + '</td><td>' + f.asset + '</td><td><span>' + f.status + '</span></td></tr>').join('')}</tbody></table></main><footer>Demonstration evidence &nbsp; / &nbsp; Fictional records</footer>`)
await page.screenshot({ path: 'public/control-register.png' })
await browser.close()
