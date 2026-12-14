import { Group, Path, type FabricObject } from 'fabric'
import type { Item } from './model'

// Original, editable art for the first session. Every contour can be ungrouped.
export function morning(vi: boolean) {
    const items: Item[] = []
    const ink = '#102e48', navy = '#164563', blue = '#286488', lake = '#288da3'
    const mist = '#8bc6c3', light = '#bee0cf', snow = '#fff6de', sun = '#fa603b'
    const path = (fill: string, d: string) => new Path(d, { fill, strokeWidth: 0 })
    function add(label: string, shapes: FabricObject[]) {
        const o: Item = shapes.length === 1 ? shapes[0] : new Group(shapes)
        o.label = label
        items.push(o)
    }
    add(vi ? 'Bầu trời' : 'Sky', [path('#f9e7bf', 'M0 0H1080V456H0Z')])
    add(vi ? 'Mặt trời' : 'Sun', [path(sun, 'M914 210A137 137 0 1 1 640 210A137 137 0 1 1 914 210Z')])
    add(vi ? 'Mây' : 'Clouds', [
        path(snow, 'M0 140H70Q90 140 92 127Q98 105 131 111Q137 82 169 82Q211 81 217 119H275Q296 119 302 139H391Q414 139 420 150H0Z M54 168H213Q208 175 189 175H54Z M583 222H832Q866 222 862 202Q860 184 888 184H937Q955 138 993 154Q1006 116 1055 123L1080 130V231H583Z M776 247H1027L996 253H777Z M540 195H725L704 201H540Z'),
        path('#f9b57b', 'M0 254H211L237 264H0Z M33 230H300L276 235H33Z M825 291H1080V305H793Z M606 150H724L700 155H585Z'),
    ])
    const bird = (x: number, y: number, w: number) =>
        path(ink, `M${x} ${y}q${w * .25} -3 ${w * .46} ${w * .08}q${w * .18} ${-w * .27} ${w * .54} ${-w * .24}q${-w * .35} ${w * .1} ${-w * .52} ${w * .39}q${-w * .18} ${-w * .16} ${-w * .48} ${-w * .23}Z`)
    add(vi ? 'Đàn chim' : 'Birds', [bird(315, 100, 38), bird(366, 76, 27), bird(396, 110, 51), bird(454, 85, 22), bird(344, 130, 21)])
    add(vi ? 'Núi xa' : 'Foothills', [
        path('#ecad85', 'M0 296L80 267L103 272L149 258L247 312L560 305L738 345L797 323L862 332L987 271L1031 259L1080 272V452H0Z'),
        path('#80b1b1', 'M0 287L54 306L82 300L187 360L246 333L691 375L783 357L811 361L911 318L938 326L1080 277V456H0Z'),
    ])
    add(vi ? 'Đỉnh Phú Sĩ' : 'Mount Fuji', [
        path(blue, 'M0 419Q220 374 399 221L456 168L483 172L499 166L542 170Q731 347 1014 422Z'),
        path(navy, 'M32 410L280 336L443 214L478 194L431 283L443 279L383 353L495 264L452 333L551 402Z'),
        path('#4e92a4', 'M535 188L623 277L599 262L689 341L638 321L710 390L630 348L560 265L576 303L528 230L470 309Z M481 210L358 329L424 242Z'),
        path(snow, 'M295 302Q372 255 456 168L483 172L499 166L542 170Q613 240 684 284L621 257L601 254L618 273L569 237L574 255L541 226L565 276L523 228L519 257L505 246L470 291L486 248L451 269L478 218L401 288L417 256L367 288L393 260Z'),
        path(light, 'M456 168L483 172L499 166L515 174L491 182L470 180L423 225L446 194L394 241Z M542 170L562 214L530 187L519 191L546 232L504 196L500 225L487 205L474 221L486 193Z M343 338L412 285L374 322Z M522 261L540 286L525 276Z'),
        path('#65a4ac', 'M0 394L218 368L335 341L293 367L427 335L391 362L458 348L549 369L532 357L628 372L605 349L789 390L1080 424H0Z'),
        path(light, 'M64 344H217Q245 324 290 332H407L391 341H291L276 352H64Z M548 321H847L808 334H683L653 329H574Z M376 387H651L603 394H349Z'),
    ])
    add(vi ? 'Bờ hồ' : 'Shore', [
        path('#397b8b', 'M0 303Q109 319 187 370L240 376L321 405L451 422H0Z M606 423L830 372L890 375L983 333L1080 320V429Z'),
        path(navy, 'M0 347L57 347L79 366L133 375L173 400L300 416L351 431H0Z M664 429L747 403L829 400L886 376L932 377L1010 350L1080 347V434Z'),
        path(ink, 'M775 431L880 408L926 404L1051 373L1080 377V433Z'),
    ])
    const water = [
        path('#55b5b6', 'M0 426H1080V720H0Z'),
        path(mist, 'M0 426H1080V438L798 446L874 451L142 480L343 462L0 470Z'),
        path(lake, 'M0 468L397 497L223 502L686 530L1080 486V720H0Z'),
        path('#18758f', 'M0 576L502 598L390 615L1080 547V720H0Z'),
        path(blue, 'M0 610L568 662L1080 605V720H0Z'),
        path(navy, 'M0 694L1080 661V720H0Z'),
    ]
    for (let i = 0; i < 69; i++) {
        const x = 10 + (i * 173 % 947), y = 431 + (i * 43 % 272)
        const w = Math.min(1078 - x, 32 + (i * 71 % 175))
        water.push(path([mist, '#43a6ae', light, lake][i % 4], `M${x} ${y}l${w} -2l${-w * .22} ${2 + i % 4}Z`))
    }
    for (let i = 0; i < 24; i++) {
        const x = 751 + Math.sin(i * 12) * (20 + i * 2), y = 429 + i * 7 + i * i * .18, w = 30 + (i * 61 % 156)
        water.push(path(i % 3 ? snow : '#ffc07e', `M${x - w / 2} ${y}l${w} -1l${-w * .4} ${2 + i % 4}Z`))
    }
    add(vi ? 'Mặt nước' : 'Lake', water)
    function sail(x: number, y: number, s: number) {
        const pieces = [
            path(ink, 'M-87 -15L72 -15L53 0H-59Z M-9 -185H-6V-12H-9Z'),
            path(snow, 'M-13 -176L-13 -25H-89Q-47 -81 -13 -176Z M-1 -151Q53 -101 65 -28H-1Z'),
            path('#f9bb80', 'M-13 -176L-13 -25H-30Z M-1 -151Q53 -101 65 -28H48Q40 -89 -1 -151Z'),
            path(sun, 'M-10 -185V-168L-56 -174Z M-85 -14H70L63 -9H-76Z'),
            path(ink, 'M-70 5H101L-43 10Z M-35 17H43L9 21Z M-12 28H37L-24 31Z'),
            path(snow, 'M-139 1H-47L-109 5Z M-45 14H16L-60 16Z M3 36H43L-30 39Z'),
        ]
        const group = new Group(pieces)
        group.set({ left: x + group.left * s, top: y + group.top * s, scaleX: s, scaleY: s })
        return group
    }
    add(vi ? 'Thuyền xa' : 'Distant sail', [sail(315, 472, .37)])
    add(vi ? 'Cánh buồm' : 'Sailboat', [sail(660, 571, 1)])
    function pine(x: number, y: number, h: number) {
        let d = `M${x} ${y - h}`
        for (let i = 1; i <= 8; i++) {
            const a = h * i / 9
            d += `L${x + a * .27} ${y - h + a}l${-a * .14} ${-a * .02}`
        }
        d += `L${x + h * .04} ${y}h${-h * .08}`
        for (let i = 8; i > 0; i--) {
            const a = h * i / 9
            d += `L${x - a * .13} ${y - h + a * .98}l${-a * .14} ${a * .02}`
        }
        return path(ink, d + 'Z')
    }
    add(vi ? 'Rừng thông' : 'Pines', [
        path(ink, 'M0 485L155 536L217 583L273 592L324 635L450 656L567 720H0Z M767 720L890 679L918 653L1080 609V720Z'),
        ...Array.from({ length: 21 }, (_, i) => pine(40 + i * 16, 537 + i * 7, 33 + (i * 31 % 64) + (20 - i) * 3)),
        pine(84, 530, 263), pine(165, 581, 217), pine(242, 614, 138),
        ...Array.from({ length: 10 }, (_, i) => pine(900 + i * 16, 688 - i * 5, 40 + (i * 37 % 58))),
        pine(1034, 656, 184),
        path('#205570', 'M0 586L96 614L148 657L93 634L116 652L0 609Z M193 622L325 665L386 707L291 673L304 686Z M955 706L1060 654L1080 660Z'),
    ])
    return { board: { name: vi ? 'Bình minh Phú Sĩ' : 'Fuji at sunrise', width: 1080, height: 720 }, items }
}
