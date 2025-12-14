#!/usr/bin/env python3

import base64
import struct

def create_simple_png(width, height, color_r=0, color_g=122, color_b=204):
    """Create a simple solid color PNG"""
    
    def crc32(data):
        """Calculate CRC32 checksum"""
        crc = 0xffffffff
        for byte in data:
            crc ^= byte
            for _ in range(8):
                if crc & 1:
                    crc = (crc >> 1) ^ 0xedb88320
                else:
                    crc >>= 1
        return crc ^ 0xffffffff
    
    # PNG signature
    png_data = b'\x89PNG\r\n\x1a\n'
    
    # IHDR chunk
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr_crc = crc32(b'IHDR' + ihdr_data)
    png_data += struct.pack('>I', len(ihdr_data)) + b'IHDR' + ihdr_data + struct.pack('>I', ihdr_crc)
    
    # IDAT chunk - simple solid color
    import zlib
    
    # Create scanlines
    scanlines = bytearray()
    for y in range(height):
        scanlines.append(0)  # Filter type 0 (None)
        for x in range(width):
            scanlines.extend([color_r, color_g, color_b])  # RGB
    
    compressed_data = zlib.compress(scanlines)
    idat_crc = crc32(b'IDAT' + compressed_data)
    png_data += struct.pack('>I', len(compressed_data)) + b'IDAT' + compressed_data + struct.pack('>I', idat_crc)
    
    # IEND chunk
    iend_crc = crc32(b'IEND')
    png_data += struct.pack('>I', 0) + b'IEND' + struct.pack('>I', iend_crc)
    
    return png_data

# Generate icons
icons = [
    ('icon16.png', 16, 16),
    ('icon32.png', 32, 32), 
    ('icon48.png', 48, 48),
    ('icon128.png', 128, 128)
]

for filename, width, height in icons:
    png_data = create_simple_png(width, height)
    with open(filename, 'wb') as f:
        f.write(png_data)
    print(f"Created {filename} ({width}x{height})")

print("All PNG icons created successfully!")