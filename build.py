"""Build the standalone browser app (requires Python 3, no dependencies)."""
from pathlib import Path
root = Path(__file__).parent
src = root / 'src'
page = (src / 'page.html').read_text(encoding='utf-8')
code = '\n\n'.join((src / f).read_text(encoding='utf-8') for f in ('core.js','gtfs.js','ui.js'))
urls = [
'https://helyimenetrend.mavcsoport.hu/hu/menetrendek/helyi-jaratok/dunaujvaros?c=3115&d=0&l=671&n=12&r=252017&s=4004&v=1857',
'https://helyimenetrend.mavcsoport.hu/hu/menetrendek/helyi-jaratok/dunaujvaros?c=3115&d=0&l=677&n=9&r=184114&s=4004&v=1295',
'https://helyimenetrend.mavcsoport.hu/hu/menetrendek/helyi-jaratok/dunaujvaros?c=3115&d=0&l=677&n=9&r=184115&s=4004&v=1295']
for i, url in enumerate(urls):
    page = page.replace(f'__MAV{i}__', url.replace('&','&amp;'))
(root / 'index.html').write_text(page.replace('__APP__',code), encoding='utf-8')
