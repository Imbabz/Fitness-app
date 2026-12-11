"""L'icône de Ridge, peinte par Cloudflare Workers AI (FLUX.2 Klein), dans le style de la référence du camp."""
import json, base64, subprocess, sys, os
D = os.path.dirname(os.path.abspath(__file__))
# S : le dossier de travail qui contient gen2/account (l'identifiant du compte, jamais commité) et plates/ref-camp-s.png
S = os.environ.get('RIDGE_GEN', os.path.join(D, '..'))
STYLE = ("Soft watercolour storybook painting in the style of the reference image: dusk blues, deep indigo, warm ochres, "
         "loose visible brush strokes, no ink outlines, matte paper texture. A square app icon: one bold simple centered composition, "
         "large clear shapes that stay readable when tiny, the painting fills the whole square edge to edge, no border, no frame, "
         "no rounded corners drawn, no text, no letters, no logo, no signature, no people, no animals. ")
V = {
 'a': "A single mountain ridge against a twilight sky: the left half of the sky still warm with a low vermilion sun setting behind the ridge, the right half deep indigo night with a thin crescent moon and a few stars. Day and night meeting over one ridge.",
 'b': "A tiny glowing campfire at the foot of a big soft mountain ridge under a deep indigo night sky with a crescent moon, warm firelight on the snow of the ridge, the fire small and bright in the lower third.",
 'c': "A big round moon rising behind one sharp snowy mountain peak at dusk, the sky graded from peach at the bottom to deep indigo at the top, a thin line of warm light along the ridge.",
}
acc = open(os.path.join(S, 'gen2', 'account')).read().strip()
for k in (sys.argv[1:] or V):
    out = os.path.join(D, f'icon-{k}--c-flux-2-klein-9b.png')
    r = subprocess.run(['curl', '-s', '--max-time', '300', '-X', 'POST', f'https://api.cloudflare.com/client/v4/accounts/{acc}/ai/run/@cf/black-forest-labs/flux-2-klein-9b',
        '--form-string', f'prompt={STYLE + V[k]}', '--form-string', 'width=1024', '--form-string', 'height=1024', '-F', f'input_image_0=@{os.path.join(S, "plates", "ref-camp-s.png")}'], capture_output=True)
    try: d = json.loads(r.stdout)
    except Exception: print('FAIL', k, r.stdout[:200], r.stderr[-300:]); continue
    if d.get('success'): open(out, 'wb').write(base64.b64decode(d['result']['image'])); print('OK', k, out)
    else: print('FAIL', k, json.dumps(d.get('errors'))[:300])
