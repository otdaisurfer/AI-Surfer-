import os
"""Chromium emulator exercises actual browser client and synthetic server, not app preview."""
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
with subprocess.Popen(['node','--import','./tests/offline-resolver.mjs','tests/toolkitSupportMobileHarness.mjs'], cwd=root, stdout=subprocess.PIPE, text=True) as server:
    try:
        port=int(server.stdout.readline().strip())
        base=f'http://127.0.0.1:{port}'
        case='aabbccddeeff00112233445566778899'
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_BIN','/usr/bin/chromium'),args=['--no-sandbox'])
            for width,height in [(360,800),(390,844)]:
                context=browser.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,device_scale_factor=2)
                context.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else route.abort())
                assert context.request.post(base+'/reset').ok
                page=context.new_page(); page.goto(base);page.wait_for_function('window.harnessReady')
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.get_by_role('button',name='Check access').tap();expect(page.locator('#result')).to_have_text('recovery')
                page.get_by_role('button',name='Download test file').tap();expect(page.locator('#result')).to_have_text('recovery')
                page.locator('#code').fill('not-a-code')
                page.get_by_role('button',name='Restore purchase').tap();expect(page.locator('#result')).to_have_text('recovery')
                page.locator('#code').fill(case)
                with page.expect_request(lambda r:r.url.endswith('/api/toolkit-support-redeem')) as req:
                    page.get_by_role('button',name='Restore purchase').tap()
                assert req.value.post_data_json=={'caseId':case}
                assert req.value.headers['authorization']=='Bearer a'
                expect(page.locator('#result')).to_have_text('ready');expect(page.locator('#code')).to_have_value('')
                page.get_by_role('button',name='Download test file').tap();expect(page.locator('#result')).to_contain_text('SYNTHETIC TEST FIXTURE ONLY')
                page.get_by_role('button',name='Switch test buyer').tap()
                page.locator('#code').fill(case);page.get_by_role('button',name='Restore purchase').tap();expect(page.locator('#result')).to_have_text('recovery')
                page.get_by_role('button',name='Download test file').tap();expect(page.locator('#result')).to_have_text('recovery')
                assert page.evaluate('window.raceTest()')=='changed'
                page.get_by_role('button',name='Sign out test buyer').tap()
                page.get_by_role('button',name='Check access').tap();expect(page.locator('#result')).to_have_text('signin')
                print(f'PASS {width}x{height}: overflow, signed-out, unentitled, invalid code, authenticated claim, exact synthetic bytes, other buyer denial, mid-response account switch')
                context.close()
            browser.close()
    finally:
        server.terminate()
