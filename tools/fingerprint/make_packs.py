"""Packs an index's many small parts into 256-part bundles, for "Download the finder" (js/finder-local.js).

  python make_packs.py fp      fp/s/XX/YY.bin  ->  fp/pack/XX.bin
  python make_packs.py mh      mh/s/XX/YY.bin  ->  mh/pack/XX.bin

A phone that searches normally downloads only the few parts each search needs (fp/s/…). A phone that chose to keep
the whole index downloads these bundles once (256 for fp/, ~47 for mh/) instead of 65,536 / 12,000 single files.

Bundle format: 256 little-endian uint32 lengths (the parts YY = 00 … ff, 0 = no such part), then the parts' bytes
in that order, unchanged. pack/index.json lists the bundles (XX) that exist. The bundles' build is the index's own (the app adds ?b=<build> to every address).
"""
import os, sys, struct, shutil

def pack(root):
    src, out = os.path.join(root, 's'), os.path.join(root, 'pack')
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(out)
    n = total = 0
    names = []
    for xx in sorted(os.listdir(src)):
        d = os.path.join(src, xx)
        if not os.path.isdir(d):
            continue
        lens, blobs = [], []
        for yy in range(256):
            f = os.path.join(d, '%02x.bin' % yy)
            b = open(f, 'rb').read() if os.path.exists(f) else b''
            lens.append(len(b))
            blobs.append(b)
        data = struct.pack('<256I', *lens) + b''.join(blobs)
        open(os.path.join(out, xx + '.bin'), 'wb').write(data)
        names.append(xx)
        n += 1
        total += len(data)
    import json
    json.dump(names, open(os.path.join(out, 'index.json'), 'w'))
    print('%s: %d bundles, %.1f MB' % (root, n, total / 1e6))

if __name__ == '__main__':
    for r in sys.argv[1:]:
        pack(r)
