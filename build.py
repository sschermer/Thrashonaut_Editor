from pathlib import Path
import sys
a=Path(sys.argv[1])/'assets'
def read(p):return Path(p).read_text(encoding='utf8')
game=read(a/'game.js')
assert 'function frame(now){' in game
game=game.replace('function frame(now){','function frame(now){if(!window.testing){prior=now;requestAnimationFrame(frame);return}')
game=game.replace("function back(){","function back(){if(window.testing&&state==='launch'){window.exitStudioTest();return true}")
sources=[read(a/(n+'.js')) for n in ('track','engine','art','sound','launch')]+[game,read('studio.js'),read('testdrive.js')]
assert all('</script' not in s.lower() for s in sources)
out=read('studio.html').replace('/*CSS*/',read('studio.css')).replace('<!--JS-->',''.join('<script>'+s+'</script>' for s in sources))
Path('Trashonaut-Studio.html').write_text(out,encoding='utf8')
