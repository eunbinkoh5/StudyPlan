"""Optional Chromium DOM/layout smoke test with mocked fetch; not a live HTTP E2E test.
Run: python tests/ui-offline-check.py (requires playwright and Chromium).
CHROMIUM_PATH may point to a system Chromium executable.
"""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1] / 'frontend'
MOCK = r"""
window.hold = true;
window.failNext = false;
window.failAfterMutation = false;
const dateOffset = n => {const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
let mockTasks = [
  {id:'1',subject:'웹개발',title:'오늘 마감',dueDate:dateOffset(0),completed:false,memo:'메모'},
  {id:'2',subject:'자료구조',title:'기한 초과',dueDate:dateOffset(-1),completed:false,memo:''},
  {id:'3',subject:'AI',title:'완료 과제',dueDate:dateOffset(2),completed:true,memo:''},
  {id:'4',subject:'A'.repeat(100),title:'B'.repeat(100),dueDate:dateOffset(7),completed:false,memo:'C'.repeat(1000)}
];
let nextId=5;
window.fetch=async (url,options={})=>{
  if(window.hold) await new Promise(resolve=>{window.releaseMock=()=>{window.hold=false;resolve();};});
  if(window.failNext){window.failNext=false;throw new TypeError('offline test');}
  const method=options.method||'GET';
  const id=url.split('/')[3];
  const response=(status,data)=>({status,ok:status>=200&&status<300,json:async()=>structuredClone(data)});
  if(method==='GET')return response(200,mockTasks);
  if(method==='POST'){const task={id:String(nextId++),...JSON.parse(options.body)};mockTasks.push(task);if(window.failAfterMutation){window.failAfterMutation=false;window.failNext=true;}return response(201,task);}
  const i=mockTasks.findIndex(t=>t.id===id);
  if(i<0)return response(404,{message:'과제를 찾을 수 없습니다.'});
  if(method==='DELETE'){mockTasks.splice(i,1);return response(204,null);}
  mockTasks[i]={...mockTasks[i],...JSON.parse(options.body)};return response(200,mockTasks[i]);
};
"""

def run():
    html=(ROOT/'index.html').read_text(encoding='utf-8')
    html=re.sub(r'<link[^>]+href="\./css/style\.css"[^>]*>', '', html)
    html=re.sub(r'<script[^>]+src="\./js/app\.js"[^>]*></script>', '', html)
    with sync_playwright() as p:
        options={'headless':True}
        if os.environ.get('CHROMIUM_PATH'):
            options['executable_path']=os.environ['CHROMIUM_PATH']
        browser=p.chromium.launch(**options)
        page=browser.new_page(viewport={'width':1440,'height':900},reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.set_content(html)
        page.add_style_tag(content=(ROOT/'css/style.css').read_text(encoding='utf-8'))
        page.add_script_tag(content=MOCK)
        for name in ['api','view-state','task-view','app']:
            source=(ROOT/f'js/{name}.js').read_text(encoding='utf-8')
            source=re.sub(r'^import .*;\n','',source,flags=re.M).replace('export ','')
            page.add_script_tag(content=source)
        expect(page.locator('#task-list')).to_contain_text('불러오는 중')
        page.evaluate('window.releaseMock()')
        expect(page.locator('#total-count')).to_have_text('4')
        expect(page.locator('#progress-rate')).to_have_text('25%')
        expect(page.locator('#soon-count')).to_have_text('1')
        expect(page.locator('#overdue-count')).to_have_text('1')
        print('PASS loading and dashboard statistics')
        page.locator('[data-page="tasks"]').click()
        expect(page.locator('#page-title')).to_have_text('일정 관리')
        page.locator('[data-filter="soon"]').click()
        expect(page.locator('#result-count')).to_have_text('총 1개의 과제')
        page.locator('#search').fill('없는 과제')
        expect(page.locator('#task-list')).to_contain_text('검색 조건에 맞는 과제가 없습니다')
        page.locator('#reset-filters').click()
        expect(page.locator('#result-count')).to_have_text('총 4개의 과제')
        page.locator('[data-filter="overdue"]').click()
        expect(page.locator('#task-list')).to_contain_text('기한 초과')
        page.locator('#reset-filters').click()
        page.locator('#sort').select_option('latest')
        expect(page.locator('.task-title').first).to_have_text('B'*100)
        print('PASS search, status filters, reset and sorting')
        page.locator('#add-task').click()
        expect(page.locator('input[name="subject"]')).to_be_focused()
        page.locator('input[name="subject"]').fill('웹개발')
        page.locator('input[name="title"]').fill('   ')
        page.locator('#save-task').click()
        expect(page.locator('#form-error')).to_contain_text('입력해 주세요')
        page.locator('input[name="title"]').fill('신규 과제')
        page.locator('#save-task').click()
        expect(page.locator('#total-count')).to_have_text('5')
        expect(page.locator('#task-dialog')).not_to_be_visible()
        row=page.locator('.task-row').filter(has=page.get_by_text('신규 과제',exact=True))
        row.locator('.edit').click()
        page.locator('input[name="title"]').fill('수정 과제')
        page.locator('#save-task').click()
        row=page.locator('.task-row').filter(has=page.get_by_text('수정 과제',exact=True))
        expect(row).to_be_visible()
        row.locator('.task-check').click()
        expect(page.locator('#done-count')).to_have_text('2')
        expect(row.locator('.task-check')).to_have_attribute('aria-pressed','true')
        expect(row.locator('.task-check')).to_be_focused(timeout=1000)
        page.once('dialog',lambda dialog:dialog.accept())
        row.locator('.delete').click()
        expect(page.locator('#total-count')).to_have_text('4')
        expect(page.locator('#reload')).to_be_focused()
        print('PASS create, validation, edit, toggle, delete and keyboard focus (mock API)')
        page.evaluate('window.failNext=true')
        page.locator('#reload').click()
        expect(page.locator('#connection-text')).to_have_text('서버 연결 확인 필요')
        expect(page.locator('#task-list')).to_contain_text('불러오지 못했습니다')
        page.locator('#reload').click()
        expect(page.locator('#connection-text')).to_have_text('서버 연결됨')
        expect(page.locator('#total-count')).to_have_text('4')
        page.evaluate('window.failAfterMutation=true')
        page.locator('#add-task').click()
        page.locator('input[name="subject"]').fill('테스트')
        page.locator('input[name="title"]').fill('저장 후 조회 실패')
        page.locator('#save-task').click()
        expect(page.locator('#notice')).to_contain_text('변경은 저장되었지만 목록 갱신에 실패')
        expect(page.locator('#task-dialog')).not_to_be_visible()
        page.locator('#reload').click()
        expect(page.locator('#total-count')).to_have_text('5')
        print('PASS load failure, recovery and save-success/reload-failure separation')
        for width in [320,390,768,1440]:
            page.set_viewport_size({'width':width,'height':900})
            page.locator('[data-page="dashboard"]').click()
            expect(page.locator('#page-title')).to_have_text('대시보드')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'dashboard overflow at {width}'
            page.locator('[data-page="tasks"]').click()
            expect(page.locator('#page-title')).to_have_text('일정 관리')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'tasks overflow at {width}'
            if width<=760:
                assert page.locator('.task-check').first.bounding_box()['width']>=44
                assert page.locator('.task-actions .edit').first.bounding_box()['height']>=44
            page.locator('#add-task').click()
            bounds=page.locator('#task-dialog').bounding_box()
            assert bounds['x']>=0 and bounds['x']+bounds['width']<=width+1
            page.keyboard.press('Escape')
            expect(page.locator('#task-dialog')).not_to_be_visible()
            print(f'PASS responsive layout and dialog at {width}px')
        assert not errors, errors
        print('PASS no uncaught JavaScript errors')
        browser.close()

if __name__=='__main__':
    run()
