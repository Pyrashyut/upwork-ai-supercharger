#!/usr/bin/env python3
"""
create-icons.py
Generate solid-color placeholder PNG icons for the UpWork AI Supercharger extension.
Run once: python3 create-icons.py
"""
import os, struct, zlib

def chunk(tag, data):
    c = tag + data
    return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c) & 0xffffffff)

def make_png(size, r, g, b):
    sig  = b'\x89PNG\r\n\x1a\n'
    ihdr = chunk(b'IHDR', struct.pack('>IIBBBBB', size, size, 8, 2, 0, 0, 0))
    raw  = b''.join(b'\x00' + bytes([r, g, b]) * size for _ in range(size))
    idat = chunk(b'IDAT', zlib.compress(raw))
    iend = chunk(b'IEND', b'')
    return sig + ihdr + idat + iend

def main():
    out = os.path.join(os.path.dirname(__file__), 'assets', 'icons')
    os.makedirs(out, exist_ok=True)
    r, g, b = 20, 168, 0   # UpWork green #14a800
    for sz in [16, 32, 48, 128]:
        path = os.path.join(out, f'icon{sz}.png')
        with open(path, 'wb') as f:
            f.write(make_png(sz, r, g, b))
        print(f'  created {path}')
    print('Icons generated.')

if __name__ == '__main__':
    main()
