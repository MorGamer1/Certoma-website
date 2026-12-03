#!/usr/bin/env python3
"""Gera index.html (página inicial da Certoma).

Uso:
  python3 build.py                              # dados fixos (os medidos no site original)
  python3 build.py --cms http://127.0.0.1:3000  # dados vindos do CMS local (cms/)
Opções: --out ficheiro.html   --locale pt   --media-base URL

Com --cms, a página lê do CMS: os blocos da página "inicio" (pela ordem do CMS), os setores, as
categorias e os produtos (menus grandes, slider, destaques). O resto (rodapé, menu lateral) ainda é fixo.
Os ícones vêm do Font Awesome Free (CC BY 4.0) e são lidos de node_modules
se existirem; caso contrário usa o ficheiro assets/icons-cache.json.
"""
import argparse, json, os, re, html, sys, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = "https://www.certoma.pt"
FILES = BASE + "/storage/files/original/"

# ---------------------------------------------------------------- ícones
def fa_path(kind, name):
    p = os.path.join(HERE, "..", "fontdl", "node_modules", "@fortawesome", "fontawesome-free", "svgs", kind, name + ".svg")
    s = open(p, encoding="utf-8").read()
    vb = re.search(r'viewBox="([^"]+)"', s).group(1)
    d = re.search(r' d="([^"]+)"', s).group(1)
    return vb, d

cache_file = os.path.join(HERE, "assets", "icons-cache.json")
if os.path.exists(os.path.join(HERE, "..", "fontdl", "node_modules")):
    ICONS = {
        "heart": fa_path("regular", "heart"),
        "heart-solid": fa_path("solid", "heart"),
        "facebook-f": fa_path("brands", "facebook-f"),
        "instagram": fa_path("brands", "instagram"),
        "linkedin-in": fa_path("brands", "linkedin-in"),
        "twitter": fa_path("brands", "twitter"),
        "youtube": fa_path("brands", "youtube"),
    }
    json.dump(ICONS, open(cache_file, "w"))
else:
    ICONS = {k: tuple(v) for k, v in json.load(open(cache_file)).items()}

SPRITE = ['<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>']
for k, (vb, d) in ICONS.items():
    SPRITE.append(f'<symbol id="i-{k}" viewBox="{vb}"><path d="{d}"/></symbol>')
# ícones de traço fino desenhados à mão (o original usa Font Awesome Pro "light"/"regular").
# Atributos de apresentação diretamente nos elementos: as regras CSS do documento não alcançam o conteúdo de <symbol> dentro de <use>.
def stroke_icon(id_, vb, body, sw):
    return (f'<symbol id="i-{id_}" viewBox="{vb}"><g fill="none" stroke="currentColor" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round">{body}</g></symbol>')
# calibrados contra os glifos do original (FA7 Pro: long-arrow / xmark Light, magnifying-glass Regular); viewBox 200x160 = caixa 1.25em x 1em
VB = "0 0 200 160"
SPRITE += [
    stroke_icon("arrow-right", VB, '<path d="M15 79.5H185M140.5 35 185 79.5 140.5 124"/>', 10),
    stroke_icon("arrow-left", VB, '<path d="M185 79.5H15M59.5 35 15 79.5 59.5 124"/>', 10),
    stroke_icon("times", VB, '<path d="M45 25 155 135M45 135 155 25"/>', 10),
    stroke_icon("search", VB, '<circle cx="84.5" cy="64.5" r="57"/><path d="M124.8 104.8 171.5 151.5"/>', 15),
    stroke_icon("sliders", "0 0 24 24", '<path d="M3 7h9M16 7h5M3 17h5M12 17h9"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>', 1.3),
    stroke_icon("phone", "0 0 24 24", '<path d="M5 3.5h4l1.6 4.2-2.3 1.5a11 11 0 0 0 6.5 6.5l1.5-2.3 4.2 1.6v4a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 3 5.7 2 2 0 0 1 5 3.5Z"/>', 1.3),
]
SPRITE.append("</defs></svg>")
SPRITE = "".join(SPRITE)

def ico(name, extra=""):
    cls = ("fa " + extra).strip()
    return f'<i class="{cls}"><svg aria-hidden="true"><use href="#i-{name}"/></svg></i>'

# ---------------------------------------------------------------- dados
SECTORS = [
    # id, nome, [(catId, nome)], título lista, filtros, produtos
    (1, "Limpeza Urbana",
     [(6, "Varredoras"), (8, "Lavadoras"), (7, "Aspiradores"), (9, "Remoção ervas daninhas"), (10, "Remoção de graffities"),
      (11, "Alta pressão"), (12, "Lavagem de contentores"), (13, "Carros de apoio"), (67, "ADN CANINO")],
     "Varredoras", ["TUDO", "4/5 m3", "1 m3", "6 m3", "2 m3"],
     [["9/ravo-r1", "RAVO R1", "Ultra compacta", "COVER_65a4fc00754b0.jpg", "1 m3", 0],
      ["22/ravo-r2", "RAVO R2", "Compacta e ágil", "cover_R2_65c4bde057f77.jpg", "2 m3", 0],
      ["37/ravo-e2", "RAVO E2", "100% elétrica", "cover_E2_65c4bd26a0c8c.png", "2 m3", 1],
      ["16/ravo-r5", "RAVO R5", "Nº 1 no mundo", "cover_ravor5_65c4bf1f53058.jpg", "4/5 m3", 0],
      ["1/ravo-r5e", "RAVO R5e", "100% elétrica", "cover_eletrica_65c4bf67cd8e1.jpg", "4/5 m3", 1],
      ["14/glutton-zen", "GLUTTON ZEN", "100% elétrica", "cover_65a51a077c7bd.jpg", "1 m3", 1],
      ["26/green-machines-400", "Green Machines 400", "Mini varredora", "GM2_S2D_659d828df3290.png", "1 m3", 0],
      ["12/green-machines-500-ze", "GREEN MACHINES 500 ZE", "100% elétrica", "500ZECOVER_65c3a6e41fbfb.jpg", "1 m3", 1],
      ["25/green-machines-500-h2", "GREEN MACHINES 500 H2", "1ª varredora do mundo a hidrogénio", "green_machines_product_inner_500h2_65c3af3f8f403.png", "1 m3", 1],
      ["11/green-machines-636", "GREEN MACHINES 636", "Eficaz e elegante", "gm636stagevtuv_65c3aeaf591ba.png", "1 m3", 0],
      ["182/green-machines-720ze", "GREEN MACHINES 720ze", "Eficaz e elegante", "GREEN_MACHINES720ZEs_fundo_6a871797de794.png", "1 m3", 0],
      ["27/macro-m40", "MACRO M40", "Limpeza extrema", "MCROM40_65c3ac8230dd9.png", "4/5 m3", 0],
      ["10/macro-m60", "MACRO M60", "Limpeza Extrema", "m60ezgif.comwebptopngconverter_65c3ade0b4a78.png", "6 m3", 0],
      ["8/disab-disa-clean", "DISAB DISA-CLEAN", "Varredora montada em chassis", "DISABCLINE130scaled_659d81081de94.png", "4/5 m3", 0]]),
    (2, "Águas e Saneamento",
     [(48, "DESOBSTRUÇÃO E LIMPEZA DE COLETORES"), (55, "INSPEÇÃO VÍDEO"), (52, "DETEÇÃO DE FUGAS DE ÁGUA"), (59, "MONITORIZAÇÃO DA REDE"),
      (57, "FRESAGEM"), (61, "REABILITAÇÃO"), (69, "OBTURADORES"), (76, "JATOS"), (78, "MÁQUINA DE FUMO")],
     "GRANDE PORTE", ["TUDO", "GRANDE PORTE", "MÉDIO PORTE", "PEQUENO PORTE"],
     [["104/muller-helicopter", "MULLER HELICOPTER", "Limpeza e Desobstrução", "HELICOPTER_Cover_65b7db3b5f65d.png", "", 0],
      ["103/muller-frontliner", "MULLER FRONTLINER", "Limpeza e Desobstrução", "Frontliner_Cover_65b8d773a8940.jpg", "", 0],
      ["106/muller-recycling", "MULLER RECYCLING", "Limpeza e Desobstrução", "cover_65b8d65794ba8.jpg", "", 0],
      ["102/muller-canalmaster", "MULLER CANALMASTER", "Limpeza e Desobstrução", "BASIC_Cover_65b7d6c9b8a01.png", "", 0],
      ["105/muller-vacumaster", "MULLER VACUMASTER", "Limpeza e Desobstrução", "VACUM_Cover_65b7d87ca6190.png", "", 0],
      ["169/metcar-19t", "METCAR 19T", "Limpeza e desobstrução", "imagem_cover_65e064c273c8e.png", "GRANDE PORTE", 0]]),
    (3, "Espaços Verdes",
     [(39, "LIMPA BERMAS E TALUDES"), (30, "BIOTRITURADORES"), (44, "LIMPEZA DE FLORESTAS"), (80, "SOFTWARE DE GESTÃO")],
     "NOREMAT", ["TUDO", "NOREMAT", "VANDAELE", "MULAG"],
     [["84/noremat-vsv", "NOREMAT VSV", "", "VSV_WHITE_65a94f71649b1.jpg", "", 0],
      ["76/noremat-magistra", "NOREMAT MAGISTRA", "", "MAGISTRA_WHITE_65a947b2694c7.jpg", "", 0],
      ["79/noremat-optima", "NOREMAT OPTIMA", "", "OTIMA_WHITE_65a949d28b9bb.jpg", "", 0],
      ["71/noremat-dextra", "NOREMAT DEXTRA", "", "DEXTRA_WHITE_65a9480422e2b.jpg", "", 0],
      ["83/noremat-tonica", "NOREMAT TONICA", "", "TONICA_WHITE_65a94bdbce0cc.jpg", "", 0],
      ["80/noremat-prodigia", "NOREMAT PRODIGIA", "", "Prodigia_White_65a949e2d274b.jpg", "", 0],
      ["70/noremat-axiona", "NOREMAT AXIONA", "", "AXIONA_WHITE_65a94d693f9a8.jpg", "", 0],
      ["82/noremat-sprinta", "NOREMAT SPRINTA", "", "Sprinta_white_65a949b4b712f.jpg", "", 0],
      ["75/noremat-elenia", "NOREMAT ELENIA", "", "Elenia_White_65a947c699a0b.jpg", "", 0]]),
    (4, "Praias e Marinas",
     [(26, "Limpeza de Praias")],
     "BEACHTECH", ["TUDO", "BEACHTECH"],
     [["175/beachtech-5500", "BEACHTECH 5500", "Limpeza de praias autopropulsionada", "BeachTech_5500_Cover_660a989f9587a.png", "", 0],
      ["42/beachtech-3000", "BEACHTECH 3000", "Limpeza de praias", "BeachTech_3000_cover_659ee089b6dd8.jpg", "", 0],
      ["41/beachtech-2500", "BEACHTECH 2500", "Limpeza de praias", "bt_2500_cover_659edbb605d89.jpg", "", 0],
      ["40/beachtech-2000", "BEACHTECH 2000", "Limpeza de praias", "BT2000_cover_659ed8ad50dae.jpg", "", 0],
      ["39/beachtech-1500", "BEACHTECH 1500", "Limpeza de praias", "bt1500_cover_659ed596cd7d5.jpg", "", 0],
      ["38/beachtech-1000", "BEACHTECH 1000", "Limpeza de praias", "beachtech1000_2_659ecdd6e1f68.jpg", "", 0],
      ["49/beachtech-sweepy", "BEACHTECH SWEEPY", "Limpeza de praias", "BT_SWEEPY_copiar_65a01c04a5c53.jpg", "", 0]]),
    (5, "Limpeza Industrial",
     [(33, "LAVADORAS DE PAVIMENTOS"), (34, "VARREDORAS DE PAVIMENTOS"), (63, "LIMPEZA DE VIDROS"), (65, "VARREDORA ASPIRADORA"),
      (73, "ASPIRADORES"), (82, "LAVADORA AUTÓNOMA")],
     "LAVADORAS", ["TUDO", "CONDUTOR APEADO", "CONDUTOR SENTADO"],
     [["61/rcm-bit", "RCM BIT", "LAVADORA DE PAVIMENTOS", "COVER_65a549531b029.jpg", "CONDUTOR APEADO", 0],
      ["62/rcm-byte-i", "RCM BYTE I", "LAVADORA DE PAVIMENTOS", "cover_byte2_69b99bf0718e4.jpg", "CONDUTOR APEADO", 0],
      ["63/rcm-byte-ii", "RCM BYTE II", "LAVADORA DE PAVIMENTOS", "cover_byte2SPROMO_69d3865572883.jpg", "CONDUTOR APEADO", 0],
      ["69/rcm-mega-i", "RCM MEGA I", "LAVADORA DE PAVIMENTOS", "cover_65a6a0d0a2a46.jpg", "CONDUTOR APEADO", 0],
      ["73/rcm-mega-ii", "RCM MEGA II", "LAVADORA DE PAVIMENTOS", "COVER_65a6a5c19ee50.jpg", "CONDUTOR APEADO", 0],
      ["77/rcm-link", "RCM LINK", "LAVADORA DE PAVIMENTOS", "link531base1200x1172_6af1fb47752e4.png", "CONDUTOR SENTADO", 0],
      ["78/rcm-giga", "RCM GIGA", "LAVADORA DE PAVIMENTOS", "COVER_65a7c304ec940.jpg", "CONDUTOR SENTADO", 0],
      ["74/rcm-icon", "RCM ICON", "LAVADORA DE PAVIMENTOS", "cover_icon_69b99f4f228ab.jpg", "CONDUTOR SENTADO", 0],
      ["81/rcm-tera", "RCM TERA", "LAVADORA DE PAVIMENTOS", "cover_65a7ffbeb1a71.jpg", "CONDUTOR SENTADO", 0]]),
]
SECTOR_IMG = {1: "LimpezaUrbana_64dcd21cb9fd0.jpg", 2: "Aguas_64dcde835ac75.jpg", 3: "Verdes_64dce78126d8a.jpg",
              4: "Praias_64dce0270e0e4.jpg", 5: "Limpezaindustrial_64dcdb08acf91.jpg"}

DESTAQUES = [
    ("29/glutton-h2o", "Glutton H2O", "cover_659e652fa27f2.png", "GLUTTON_FAMALICAO_65c51b915092e.jpg", True),
    ("74/rcm-icon", "RCM ICON", "cover_icon_69b99f4f228ab.jpg", "icon2_65a7b65b3c789.jpg", False),
    ("141/adn-canino", "ADN CANINO", "fotodealtaresolucaodogoldenretrieverisoladanofundobranco_65c3a50268d86.jpg",
     "duasmeninaselegantesemumcampoensolaradocomcaes_65c51b0a3e698.jpg", False),
]

# imagens como URL completa (o CMS devolve URLs, não nomes de ficheiro)
SECTORS = [(sid, n, c, t, f, [[h, pn, sub, FILES + img, flt, ele] for h, pn, sub, img, flt, ele in items])
           for sid, n, c, t, f, items in SECTORS]
SECTOR_IMG = {k: FILES + v for k, v in SECTOR_IMG.items()}
DESTAQUES = [(h, n, FILES + c, FILES + hv, el) for h, n, c, hv, el in DESTAQUES]

# a página inicial é uma lista de blocos (a mesma forma que o CMS entrega)
BLOCKS = [
    {"type": "videoBanner", "video": FILES + "DSCF6037_3_6af4b2aeee601.mp4", "eyebrow": "INTELIGÊNCIA ARTIFICIAL INTEGRADA",
     "heading": "LAVADORA AUTÓNOMA", "emphasis": "RILEY ROBOT", "button_label": "Saiba Mais", "button_link": "/produtos/183/riley-robot"},
    {"type": "videoBanner", "video": FILES + "Sequencia_01_10_6af5aff952c60.mp4", "eyebrow": "1986 - 2026",
     "heading": "A QUALIDADE APROXIMA-NOS\nHÁ 40 ANOS", "emphasis": "", "button_label": "Saiba Mais", "button_link": "/sobre-nos"},
    {"type": "categorySlider", "cards": [{"id": sid, "name": n, "image": SECTOR_IMG[sid]} for sid, n, *_ in SECTORS]},
    {"type": "featuredProducts", "title": "Destaques", "counter_total": 4, "items": DESTAQUES},
    {"type": "discover", "title": "Descubra o nosso mundo", "button_label": "Saiba Mais", "button_link": "/sobre-nos",
     "image": FILES + "DescubraMundoCertoma_6475f6f9537c6.jpg", "width": 1920, "height": 406},
]

e = html.escape

# ---------------------------------------------------------------- cabeçalho
def mega_menu(sec):
    sid, name, cats, title, filters, items = sec
    out = []
    out.append(f'<div class="menuProductContent" id="menuProduct-{sid}"><div class="menuProductLeft">')
    out.append(f'<div class="menuProductClose closeBtn" data-action="close-product" role="button" aria-label="Fechar">{ico("times")}</div>')
    out.append('<div class="container-fluid h-100"><div class="row h-100"><div class="col-12 col-xxl-11 offset-xxl-1"><div class="row h-100">')
    out.append(f'<div class="col-4" id="subMenu-{sid}"><div class="spacer60"></div>')
    for i, (cid, cname) in enumerate(cats):
        out.append(f'<div class="mb30"><span class="linkLine{" active" if i == 0 else ""}" data-action="load-products" data-cat="{cid}" data-sector="{sid}" data-first="{1 if i == 0 else 0}">{e(cname)}</span></div>')
    out.append('<div class="spacer60"></div></div>')
    out.append(f'<div class="col-8 br-l" id="loadProductsList-{sid}"><div class="row">')
    out.append('<div class="col-10 m-3 d-flex flex-column flex-md-row"><div class="align-items-center filterDesktop">Filtrar por</div>'
               f'<div class="t20 align-items-center filterMobile" data-action="toggle-filter">{ico("sliders", "me-3")} FILTRAR</div>'
               '<div class="mobileFilter">')
    for j, f in enumerate(filters):
        val = "" if j == 0 else f
        fid = f"filter-{sid}-{j}"
        out.append(f'<div class="d-flex align-items-center mx-md-3"><input type="radio" name="filter-{sid}" id="{fid}" data-action="filter" data-sector="{sid}" value="{e(val)}"{" checked" if j == 0 else ""}><label for="{fid}">{e(f)}</label></div>')
    out.append('</div></div><div class="col-12 br-b"></div>')
    out.append('<div class="col-12 scrollMenuProduct"><div class="row filterProducts">')
    out.append(f'<div class="col-12"><div class="spacer60"></div><div class="text-center poppins light t50 text-uppercase" data-role="list-title">{e(title)}</div></div>')
    for href, pname, sub, img, flt, ele in items:
        out.append(f'<div class="col-12 col-md-4 productMenuOff" data-filter="{e(flt)}"><div class="spacer30"></div>'
                   f'<a href="{BASE}/produtos/{href}" class="productMenuItem"><div class="position-relative"><div class="menuProductImg">'
                   f'<img data-src="{img}" alt="{e(pname)}"></div>'
                   + (f'<img src="{BASE}/images/eletric.svg" class="eletricIcon m-3 m-lg-4" alt="">' if ele else '')
                   + '</div>'
                   '<div class="d-flex justify-content-between br-t mt-3 pt-3"><div class="me-2 productMenuName">'
                   f'<div class="c-gray bold text-uppercase ls4">{e(pname)}</div><div class="c-gray">{e(sub)}</div></div>'
                   f'<div class="c-gray productMenuWishlist"><span data-action="wish" data-id="{href.split("/")[0]}" class="pointer wishlistIcon" role="button" aria-label="Adicionar à lista de desejos">{ico("heart")}</span></div></div></a>'
                   '<div class="spacer30"></div></div>')
    out.append('</div></div></div></div></div></div></div></div></div></div>')
    return "".join(out)

def header():
    h = []
    h.append('<header class="navWhite" id="siteHeader">')
    # barra desktop
    h.append('<div class="container-fluid desktopMenu"><div class="row justify-content-center"><div class="col-12 col-xxl-10 headerBarCol"><div class="navMenu">'
             f'<a href="{BASE}"><img src="{BASE}/storage/company/certoma-azul-menu_2023-02-07-16-41-14.svg" class="logo" alt="Certoma">'
             f'<img src="{BASE}/storage/company/certoma-branco-menu_2023-02-07-16-41-14.svg" class="logoAlternative" alt="Certoma"></a>'
             '<div class="navList">')
    for sid, name, *_ in SECTORS:
        h.append(f'<a class="navItem ls4" role="button" tabindex="0" data-action="toggle-product" data-n="{sid}">{e(name)}</a>')
    h.append(f'<a href="{BASE}/pedir-orcamento" class="btnOrcamento">Pedir Orçamento</a>'
             f'<a class="navItem icon20" role="button" tabindex="0" aria-label="Lista de desejos" data-action="toggle-product" data-n="0">{ico("heart")}</a>'
             f'<a class="navItem icon20" role="button" tabindex="0" aria-label="Pesquisar" data-action="open-search">{ico("search")}</a>'
             '<div class="menuBtn" role="button" tabindex="0" aria-label="Menu" data-action="open-menu"><div class="icon-left"></div><div class="icon-right"></div></div>'
             '</div></div></div></div></div>')
    # painel lateral
    h.append(f'<div class="menuRight"><div class="closeBtn ms-auto" data-action="close-menu" role="button" aria-label="Fechar">{ico("times")}</div><div class="spacer30"></div>')
    for label, path in [("Sobre Nós", "sobre-nos"), ("Notícias", "noticias"), ("Elétricos", "eletricos"), ("Usados", "usados"),
                        ("Aluguer Operacional", "aluguer-operacional"), ("Recrutamento", "recrutamento"),
                        ("Merchandising", "merchandising"), ("Contactos", "contactos")]:
        h.append(f'<div class="rightItem ls4"><a href="{BASE}/{path}">{label}</a></div>')
    h.append('<div class="spacer30"></div>'
             f'<div class="bold d-flex align-items-center"><span class="phoneIcon">{ico("phone")}</span>'
             '<a href="tel:+351231947620" class="ms-3 t18"><span class="regular">(+351)</span> 231 947 620<br><small class="light t12">Chamada para rede fixa nacional</small></a></div>'
             '<div class="spacer30"></div>'
             f'<div class="rightItem"><small class="light t12"><a href="{BASE}/contactos#contactForm" class="t14 poppins semibold">FORMULÁRIO DE CONTACTO</a></small></div>'
             '<div class="spacer30"></div>' + socials(menu=True) + '</div>')
    # mega menus
    h.append('<div class="menuProduct">' + "".join(mega_menu(s) for s in SECTORS) + '</div>')
    # lista de desejos
    h.append('<div class="menuProduct"><div class="menuProductContent" id="menuProduct-0"><div class="menuProductLeft"><div class="menuProductClose closeBtn" data-action="close-product" role="button" aria-label="Fechar">' + ico("times") + '</div>'
             '<div class="container-fluid h-100"><div class="row justify-content-center"><div class="col-12 col-xxl-8 col-lg-10"><div>'
             '<div class="spacer60 md-spacer0"></div>'
             '<div class="t80 poppins extralight text-center text-uppercase">Lista de desejos</div>'
             '<div class="spacer60 md-spacer30 xs-spacer30"></div>'
             '<p class="text-center c-gray" data-role="wish-empty">Ainda não adicionou produtos à lista.</p>'
             '<div class="row mt-4"><div class="col-12 d-flex justify-content-center">'
             f'<a class="btnTransparent mobileWidth100 d-flex align-items-center" href="#">Enviar a um amigo</a></div></div>'
             '<div class="spacer60 md-spacer30"></div>'
             f'<div class="row mt-4"><div class="col-12 text-center"><a class="btnBlue printBtn" href="#">Imprimir lista</a> <a class="btnBlue printBtn" href="{BASE}/contactos#contactForm">Pedir mais informações</a></div></div>'
             '</div></div></div></div></div></div></div>')
    # pesquisa
    h.append('<div class="searchModal" id="searchModal"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">'
             '<div class="spacer30 md-spacer0"></div>'
             f'<div class="closeBtn ms-auto hiddenTablet" data-action="close-search" role="button" aria-label="Fechar">{ico("times")}</div>'
             '<div class="row justify-content-center"><div class="col-12 col-xxl-8"><div class="spacer60 md-spacer0"></div>'
             '<form action="#" onsubmit="return false"><div class="mobileSearchTitle">'
             f'<div class="closeBtn" data-action="close-search" role="button" aria-label="Fechar">{ico("times")}</div>'
             '<label class="t25 light text-uppercase" for="searchInput">Pesquisar</label></div>'
             f'<div class="formSearchInput"><input id="searchInput" type="text" placeholder="O que procura?" autocomplete="off"><button type="submit" aria-label="Pesquisar">{ico("search")}</button></div></form>'
             '</div></div></div></div></div></div>')
    # barra móvel
    h.append('<div class="mobileMenu">'
             f'<a href="{BASE}"><img src="{BASE}/storage/company/certoma-azul-menu_2023-02-07-16-41-14.svg" class="logo" alt="Certoma">'
             f'<img src="{BASE}/storage/company/certoma-branco-menu_2023-02-07-16-41-14.svg" class="logoAlternative" alt="Certoma"></a>'
             '<div class="mobileIconList">'
             f'<a class="iconMobile" role="button" tabindex="0" aria-label="Lista de desejos" data-action="toggle-product" data-n="0">{ico("heart")}</a>'
             f'<a class="iconMobile" role="button" tabindex="0" aria-label="Pesquisar" data-action="open-search">{ico("search")}</a>'
             '<div class="menuBtn" role="button" tabindex="0" aria-label="Menu" data-action="mobile-menu"><div class="icon-left"></div><div class="icon-right"></div></div>'
             '</div></div>')
    h.append('<div id="mainMobile" class="mobileMenuTab">')
    for sid, name, *_ in SECTORS:
        h.append(f'<div class="itemMenuMobile" role="button" tabindex="0" data-action="mobile-tab" data-tab="product-{sid}">{e(name)}</div>')
    h.append('<div class="itemMenuMobile" role="button" tabindex="0" data-action="mobile-tab" data-tab="aCertoma">A Certoma</div></div>')
    h.append('<div id="aCertoma" class="mobileMenuTab"><div class="mobileTabTitle"><div class="closeBtn" data-action="mobile-tab" data-tab="mainMobile" role="button" aria-label="Voltar">' + ico("arrow-left") + '</div>A Certoma</div>')
    for label, path in [("Sobre Nós", "sobre-nos"), ("Notícias", "noticias"), ("Elétricos", "eletricos"), ("Usados", "usados"),
                        ("Aluguer Operacional", "aluguer-operacional"), ("Recrutamento", "recrutamento"),
                        ("Merchandising", "merchandising"), ("Contactos", "contactos")]:
        h.append(f'<a class="itemMenuMobile" href="{BASE}/{path}">{label}</a>')
    h.append('</div>')
    for sid, name, cats, *_ in SECTORS:
        h.append(f'<div id="product-{sid}" class="mobileMenuTab"><div class="mobileTabTitle"><div class="closeBtn" data-action="mobile-tab" data-tab="mainMobile" role="button" aria-label="Voltar">{ico("arrow-left")}</div>{e(name)}</div>')
        for cid, cname in cats:
            h.append(f'<div class="itemMenuMobile finalItem">{e(cname)}</div>')
        h.append('</div>')
    h.append('</header>')
    return "".join(h)

def socials(menu=False):
    items = [("facebook", "facebook-f", "https://www.facebook.com/CertomaPt", "Facebook"),
             ("instagram", "instagram", "https://www.instagram.com/certoma/", "Instagram"),
             ("linkedin", "linkedin-in", "https://www.linkedin.com/company/certoma/", "LinkedIn"),
             ("twitter", "twitter", "https://twitter.com/certomapt", "Twitter"),
             ("youtube", "youtube", "https://www.youtube.com/channel/UC48nqUNgckrjeb3-yc0xo7g", "YouTube")]
    out = ['<div class="d-flex align-items-center' + ('' if menu else ' justify-content-center justify-content-md-start') + '">']
    for i, (cls, icon, url, label) in enumerate(items):
        me = "" if i == len(items) - 1 else " me-2"
        aos = "" if menu else f' data-aos="fade-up"' + (f' data-aos-delay="{i*100}"' if i else "")
        out.append(f'<a href="{url}" target="_blank" rel="noopener" aria-label="{label}" class="socialIcon {cls}{me}"{aos}>{ico(icon)}</a>')
    out.append('</div>')
    return "".join(out)

# ---------------------------------------------------------------- secções
def link(u):
    """Ligações do CMS começam por "/" (relativas ao site); as completas ficam como estão."""
    u = (u or "").strip()
    return BASE + u if u.startswith("/") else (u or "#")

def banner(b, first):
    """Banner com vídeo. O primeiro da página é o <h1>; "emphasis" vai numa linha própria, a negrito."""
    lines = [e(l.strip()) for l in (b.get("heading") or "").splitlines() if l.strip()]
    h_html = "<br> ".join(lines)
    h_style = "font-family:poppins;font-size:52px"
    if b.get("emphasis"):
        h_html += ' <br><strong style="font-weight:900">' + e(b["emphasis"]) + "</strong>"
        h_style += ";font-weight:100;"
    h_tag = "h1" if first else "h2"
    return (f'<section><div class="position-relative"><div class="videoBanner"><video width="100%" height="100vh" autobuffer autoplay loop muted playsinline>'
            f'<source src="{e(b.get("video") or "")}" type="video/mp4"></video></div>'
            '<div class="container-fluid videoBannerContent"><div class="row justify-content-center"><div class="col-12 col-xxl-10">'
            f'<div class="bold c-white" data-aos="fade-up">{e(b.get("eyebrow") or "")}</div><div class="spacer15 xs-spacer0"></div>'
            f'<div class="c-white" data-aos="fade-up" data-aos-delay="100"><{h_tag} style="{h_style}">{h_html}</{h_tag}></div>'
            f'<div class="spacer30 xs-spacer15"></div><a href="{e(link(b.get("button_link")))}" class="btnBlue btnLarge d-inline-block" data-aos="fade-up" data-aos-delay="200">{e(b.get("button_label") or "Saiba Mais")}</a>'
            '</div></div></div></div></section>')

def sectors_section(b):
    strip_n = 10
    out = ['<section><div class="spacer90 md-spacer30"></div><div class="slideCats" id="slideCats">']
    for c in b["cards"]:
        name = c["name"]
        strips = "".join(f'<div class="scrolling">{(e(name) + "&emsp;") * 3}</div>' for _ in range(strip_n))
        out.append(f'<div class="catSlide"><div class="catItem" data-cat="{c["id"]}">'
                   f'<img src="{e(c["image"])}" class="w-100" width="400" height="530" alt="{e(name)}">'
                   f'<div class="textCat" aria-hidden="true">{strips}</div>'
                   f'<div class="catSlideText"><span>{e(name)}</span><div class="arrowCatSlide">{ico("arrow-right")}</div></div></div></div>')
    out.append('</div></section>')
    return "".join(out)

def destaques_section(b):
    out = ['<section><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">'
           f'<div class="spacer30"></div><div class="t50 poppins light text-center text-uppercase" data-aos="fade-up">{e(b.get("title") or "")}</div><div class="spacer30"></div>'
           '<div class="slideDestaque" id="slideDestaque" data-aos="fade-up" data-aos-delay="200">']
    for href, name, img, hover, ele in b["items"]:
        out.append('<div class="itemDestaque"><div class="spacer30"></div><div class="bg-lightGray">'
                   f'<a href="{BASE}/produtos/{href}" class="productMenuItem" style="height:100%;display:flow-root">'
                   '<div class="position-relative"><div class="squareImg">'
                   f'<img src="{e(img)}" class="prodImg imgProdDefault" alt="{e(name)}"><img src="{e(hover)}" class="prodImg imgProdHover" alt="">'
                   '</div>' + (f'<img src="{BASE}/images/eletric.svg" class="eletricIcon m-3 m-lg-4" alt="">' if ele else '') + '</div>'
                   '<div class="d-flex justify-content-between align-items-center m-3 m-lg-4">'
                   f'<div class="t20 bold text-uppercase me-2">{e(name)}</div><div class="arrowProductDestaque">{ico("arrow-right")}</div></div></a></div>'
                   '<div class="spacer30"></div></div>')
    out.append('</div>'
               f'<div class="arrowsMobile"><div class="leftMobile leftDestaque" role="button" aria-label="Anterior">{ico("arrow-left")}</div>'
               f'<div class="countMobile"><span class="c-blue destaqueCount">1</span><span class="c-gray">/{b["counter_total"]}</span></div>'
               f'<div class="rightMobile rightDestaque" role="button" aria-label="Seguinte">{ico("arrow-right")}</div></div>'
               '<div class="spacer90"></div></div></div></div></section>')
    return "".join(out)

def world_section(b):
    return ('<section><div class="spacer60"></div><div class="text-center">'
            f'<div class="t50 poppins text-uppercase light" data-aos="fade-up">{e(b.get("title") or "")}</div>'
            '<div class="spacer60"></div>'
            f'<a href="{e(link(b.get("button_link")))}" class="btnBlue" data-aos="fade-up" data-aos-delay="200">{e(b.get("button_label") or "Saiba Mais")}</a></div><div class="spacer60"></div>'
            f'<div class="animateWorld"><img src="{e(b.get("image") or "")}" id="animateWordImg" width="{b.get("width") or 1920}" height="{b.get("height") or 406}" alt=""></div></section>')

def render_blocks(blocks):
    """Um bloco do CMS -> uma secção da página, pela ordem recebida."""
    out, first_banner = [], True
    for b in blocks:
        t = b["type"]
        if t == "videoBanner":
            out.append(banner(b, first_banner)); first_banner = False
        elif t == "categorySlider":
            out.append(sectors_section(b))
        elif t == "featuredProducts":
            out.append(destaques_section(b))
        elif t == "discover":
            out.append(world_section(b))
        else:   # blocos que o CMS já tem mas o front-end ainda não desenha (cta, textImage...)
            print(f"aviso: o bloco '{t}' ainda não tem desenho no front-end; foi ignorado", file=sys.stderr)
            out.append(f"<!-- bloco '{t}' sem desenho no front-end -->")
    return "\n".join(out)

# ---------------------------------------------------------------- rodapé
def footer():
    f = []
    f.append('<footer class="bg-lightGray"><div class="container-fluid"><div class="row justify-content-center"><div class="col-12 col-xxl-10">'
             '<div class="spacer90 xs-spacer60"></div><div class="row">')
    f.append('<div class="col-md-6 col-lg-3">'
             f'<img src="{BASE}/storage/company/certoma-footer_2023-02-08-11-06-37.svg" class="logo d-block mx-auto mx-md-0" alt="Certoma - Comércio Técnico De Máquinas Lda Logo Footer" data-aos="fade-right">'
             '<div class="spacer60 xs-spacer30"></div>' + socials() + '<div class="xs-spacer30"></div></div>')
    def col(title, body, first=False):
        return ('<div class="col-md-6 col-lg mobileCollapseFooter' + (' firstCollapse' if first else '') + '"><div class="md-spacer30 xs-spacer0"></div>'
                f'<p class="t14 text-uppercase bold ls4" data-action="collapse-footer" data-aos="fade-up">{title}</p><div class="spacer30 xs-spacer0"></div>{body}</div>')
    def links(items, upper=True):
        return '<ul class="footerItemList t14 text-uppercase ls4">' + "".join(f'<li><a href="{u}" data-aos="fade-up">{t}</a></li>' for t, u in items) + '</ul>'
    f.append(col("Serviços", links([("Assistência e Manutenção", BASE + "/assistencia-e-manutenção"), ("Aluguer Operacional", BASE + "/aluguer-operacional")]), True))
    f.append(col("Informações", links([("Notícias", BASE + "/noticias"), ("Catálogos", BASE + "/catalogos"), ("Marcas", BASE + "/sobre-nos#brands"),
                                       ("CAMPANHAS", BASE + "/campanhas"), ("AVALIAÇÃO DE FORNECEDORES", BASE + "/avaliacao-de-fornecedores")])))
    contacts = [("Comercial", "vendas@certoma.pt"), ("Marketing", "marketing@certoma.pt"), ("Administrativo", "contabilidade@certoma.pt"), ("Assistência Técnica", "posvenda@certoma.pt")]
    f.append(col("Contactos", '<ul class="footerItemList t14 ls4">' + "".join(f'<li data-aos="fade-up">{n}<br><a href="mailto:{m}" class="linkBlue">{m}</a></li>' for n, m in contacts) + '</ul>'))
    f.append('<div class="col-md-12 col-lg mt-3 mt-md-0 newsletterMobile"><div class="md-spacer30 xs-spacer0"></div>'
             '<p class="t14 text-uppercase bold ls4" data-aos="fade-up">Subscreva a nossa newsletter</p><div class="spacer30"></div>'
             '<form id="newsletter" novalidate><div class="position-relative" data-aos="fade-up">'
             '<input class="footerInput t18" type="text" placeholder="Email" name="email" aria-label="Email" autocomplete="email">'
             f'<button type="submit" id="submitNewsletter" aria-label="Subscrever">{ico("arrow-right")}</button></div><div class="spacer15"></div>'
             '<label class="main t14 position-relative" data-aos="fade-up"><input type="checkbox" name="rgpd" class="me-2" id="rgpd"> Aceito os&nbsp;'
             f'<a href="{BASE}/politica-de-privacidade" target="_blank" rel="noopener">Política de Privacidade</a></label><div class="spacer15"></div>'
             '<div id="returnNewsletter" class="alert" style="display:none" role="status"></div></form></div></div>')
    f.append('<div class="spacer60 md-spacer30"></div><div class="row certificados align-items-center gx-0 gx-xxl-5">')
    f.append('<div class="col-lg-2 order-3 order-sm-1"><div class="md-spacer30 xs-spacer0"></div>'
             f'<img src="{BASE}/images/Logo-Empresas-Familiares-Preto.png" width="260" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="Logo Empresas Familiares" data-aos="fade-up"></div>')
    f.append('<div class="col-lg-2 order-4 order-sm-2" style="padding-right:20px"><div class="md-spacer30 xs-spacer0"></div>'
             f'<img src="{BASE}/images/SGS-PME.svg" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="SGS PME" data-aos="fade-up"></div>')
    f.append('<div class="col-lg-2 order-2 order-sm-3"><div class="md-spacer30 xs-spacer0"></div><a href="https://www.livroreclamacoes.pt/INICIO/" target="_blank" rel="noopener">'
             f'<img src="{BASE}/images/Livro-Reclamacoes.svg" class="mt-3 mt-sm-0 d-block mx-auto mx-lg-0" alt="Livro de Reclamações" data-aos="fade-up"></a><div class="md-spacer30 xs-spacer0"></div></div>')
    f.append('<div class="col-lg-6 order-1 order-sm-4 text-center text-xxl-start">'
             f'<a href="{BASE}/politica-de-privacidade" class="mb-0 text-uppercase t14 medium c-black me-4" data-aos="fade-up">Política de Privacidade</a> '
             f'<a href="{BASE}/cookies" class="mb-0 text-uppercase t14 medium c-black me-4" data-aos="fade-up">Política de qualidade</a></div></div>')
    f.append('<div class="spacer60 md-spacer30"></div><hr class="footerHr"><div class="spacer30 md-spacer15"></div>'
             '<div class="d-flex justify-content-between align-items-center copyrights"><div><p class="c-black t12 regular">© Copyright 2023 Certoma - Comércio Técnico De Máquinas Lda | Todos os direitos reservados.</p></div>'
             '<div><p class="c-black t12 regular"> developed by <a href="https://critec.pt" target="_blank" rel="noopener" class="critec">critec</a></p></div></div>'
             '<div class="spacer30 md-spacer15"></div></div></div></div></footer>')
    return "".join(f)

def chat_widget():
    """Botão flutuante "Liguem-me grátis" (o ícone do original está partido, por isso o botão é invisível)."""
    icon = f'{BASE}/images/iconphone.svg'
    return ('<div class="btnChat">'
            f'<img src="{icon}" class="pointer" alt="" data-action="open-chat">'
            '<div class="chatContent">'
            f'<div class="d-flex t25 poppins light"><img src="{icon}" height="25" class="me-4" alt="">Liguem-me grátis</div>'
            '<div class="spacer15"></div><div class="t18 c-darkGray">Dias úteis<br> 09h00-12h30 às 14h00-18h30</div><div class="spacer15"></div>'
            '<form class="formBuild" id="formBuild-2" novalidate>'
            '<div class="formBuild-input" data-aos="fade-up"><label for="chatNome">Nome</label><input type="text" name="nome" id="chatNome"></div>'
            '<div class="formBuild-input" data-aos="fade-up"><label for="chatTel">Telefone</label><input type="number" name="telefone" id="chatTel"></div>'
            '<button type="button" id="submitForm-2" data-action="chat-send" data-aos="fade-up">Enviar</button>'
            '<div class="spacer15"></div><div id="returnResult-2" class="alert" style="display:none" role="status"></div></form>'
            '<div class="spacer15"></div>'
            f'<div class="closeBtn ms-auto" data-action="close-chat" role="button" tabindex="0" aria-label="Fechar">{ico("times")}</div>'
            '</div></div>')

# ---------------------------------------------------------------- dados do CMS
def cms_get(base, path, **params):
    url = base.rstrip("/") + path + "?" + urllib.parse.urlencode(params)
    loopback = urllib.parse.urlparse(url).hostname in ("127.0.0.1", "localhost", "::1")
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({})) if loopback else urllib.request.build_opener()
    try:
        with opener.open(urllib.request.Request(url, headers={"Accept": "application/json"}), timeout=30) as r:
            return json.load(r)
    except Exception as ex:
        sys.exit(f"Não consegui ler o CMS em {url}\n  {ex}\n  (o CMS está ligado? corre 'npm run dev' na pasta cms/)")

def ref_id(x):
    """Uma relação vem como número/texto (profundidade 0) ou como documento (profundidade 1)."""
    return x.get("id") if isinstance(x, dict) else x

def load_cms(cms, locale, media_base):
    """Lê categorias, produtos e a página "inicio" do CMS e devolve (SECTORS, BLOCKS) na forma que o resto do script usa."""
    q = dict(locale=locale, limit=1000, depth=1)
    cats = cms_get(cms, "/api/categories", sort="order", **q)["docs"]
    prods = cms_get(cms, "/api/products", sort="order", **q)["docs"]
    pages = cms_get(cms, "/api/pages", **{"where[slug][equals]": "inicio"}, **q)["docs"]
    if not pages:
        sys.exit("O CMS não tem a página 'inicio' publicada (corre 'npm run seed' na pasta cms/).")

    def media(m, legacy=""):
        if isinstance(m, dict) and m.get("url"):
            u = m["url"]
            return u if u.startswith("http") else media_base.rstrip("/") + u
        return legacy or ""

    def dom_id(c):          # o front-end usa estes valores em ids de HTML e em data-*; a 1.ª escolha é o ID do site antigo
        return c.get("legacyId") or f"n{c['id']}"

    by_id = {c["id"]: c for c in cats}
    sectors_docs = [c for c in cats if not c.get("parent")]
    children = {}
    for c in cats:
        if c.get("parent"):
            children.setdefault(ref_id(c["parent"]), []).append(c)

    def product_row(p):
        href = f'{p.get("legacyId") or p["id"]}/{p["slug"]}'
        return [href, p["name"], p.get("shortText") or "", media(p.get("cover"), p.get("legacyCoverUrl")),
                p.get("filterLabel") or "", 1 if p.get("electric") else 0]

    sectors = []
    for sec in sectors_docs:
        kids = children.get(sec["id"], [])
        ids = {sec["id"]} | {k["id"] for k in kids}
        items = [product_row(p) for p in prods if ids & {ref_id(x) for x in (p.get("categories") or [])}]
        title = sec.get("menuListTitle") or (kids[0]["name"] if kids else sec["name"])
        filters = ["TUDO"] + [f["label"] for f in (sec.get("menuFilters") or [])]
        sectors.append((dom_id(sec), sec["name"], [(dom_id(k), k["name"]) for k in kids], title, filters, items))

    prod_by_id = {p["id"]: p for p in prods}
    blocks = []
    for b in pages[0].get("blocks") or []:
        t = b.get("blockType")
        if t == "videoBanner":
            blocks.append({"type": t, "video": media(b.get("video"), b.get("videoUrl")), "eyebrow": b.get("eyebrow") or "",
                           "heading": b.get("heading") or "", "emphasis": b.get("emphasis") or "",
                           "button_label": b.get("buttonLabel") or "Saiba Mais", "button_link": b.get("buttonLink") or ""})
        elif t == "categorySlider":
            cards = []
            for r in b.get("categories") or []:
                c = by_id.get(ref_id(r))
                if c:
                    cards.append({"id": dom_id(c), "name": c["name"], "image": media(c.get("image"), c.get("legacyImageUrl"))})
            blocks.append({"type": t, "cards": cards})
        elif t == "featuredProducts":
            refs = [ref_id(r) for r in (b.get("products") or [])]
            chosen = [prod_by_id[i] for i in refs if i in prod_by_id] if refs else [p for p in prods if p.get("featured")]
            items = []
            for p in chosen:
                cover = media(p.get("cover"), p.get("legacyCoverUrl"))
                items.append((f'{p.get("legacyId") or p["id"]}/{p["slug"]}', p["name"], cover,
                              media(p.get("hoverImage"), p.get("legacyHoverUrl")) or cover, bool(p.get("electric"))))
            blocks.append({"type": t, "title": b.get("title") or "", "counter_total": len(items), "items": items})
        elif t == "discover":
            img = b.get("image")
            blocks.append({"type": t, "title": b.get("title") or "", "button_label": b.get("buttonLabel") or "Saiba Mais",
                           "button_link": b.get("buttonLink") or "", "image": media(img, b.get("legacyImageUrl")),
                           "width": img.get("width") if isinstance(img, dict) else None,
                           "height": img.get("height") if isinstance(img, dict) else None})
        else:
            blocks.append({"type": t})
    return sectors, blocks

ap = argparse.ArgumentParser(description="Gera index.html (página inicial da Certoma).")
ap.add_argument("--cms", help="endereço do CMS (ex.: http://127.0.0.1:3000); sem isto usa os dados fixos")
ap.add_argument("--locale", default="pt")
ap.add_argument("--media-base", help="onde estão os ficheiros do CMS (por omissão, o próprio endereço do CMS)")
ap.add_argument("--out", default=os.path.join(HERE, "index.html"))
ARGS = ap.parse_args()
if ARGS.cms:
    SECTORS, BLOCKS = load_cms(ARGS.cms, ARGS.locale, ARGS.media_base or ARGS.cms)

# ---------------------------------------------------------------- página
PAGE = f'''<!DOCTYPE html>
<html lang="pt">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Início - Certoma - Comércio Técnico De Máquinas Lda</title>
<meta name="description" content="Recriação da página inicial da Certoma (teste de fidelidade). Não é o site oficial.">
<meta name="robots" content="noindex,nofollow">
<link rel="stylesheet" href="assets/css/home.css">
</head>
<body>
{SPRITE}
{header()}
{render_blocks(BLOCKS)}
{footer()}
{chat_widget()}
<loader aria-hidden="true"><div class="loader"></div></loader>
<script src="assets/js/home.js"></script>
</body>
</html>
'''

open(ARGS.out, "w", encoding="utf-8").write(PAGE)
print(ARGS.out, "escrito:", len(PAGE), "bytes", "(CMS: " + ARGS.cms + ")" if ARGS.cms else "(dados fixos)")
