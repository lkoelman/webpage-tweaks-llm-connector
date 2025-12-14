#!/bin/bash

# Simple icon generation script
# Creates basic colored squares as placeholder icons

# Create 16x16 icon
echo "Creating 16x16 icon..."
cat > icon16.svg << 'EOF'
<svg width="16" height="16" xmlns="http://www.w3.org/2000/svg">
  <rect width="16" height="16" fill="#007acc"/>
  <text x="8" y="12" font-family="Arial" font-size="10" fill="white" text-anchor="middle">T</text>
</svg>
EOF

# Create 32x32 icon
echo "Creating 32x32 icon..."
cat > icon32.svg << 'EOF'
<svg width="32" height="32" xmlns="http://www.w3.org/2000/svg">
  <rect width="32" height="32" fill="#007acc"/>
  <text x="16" y="22" font-family="Arial" font-size="18" fill="white" text-anchor="middle">T</text>
</svg>
EOF

# Create 48x48 icon
echo "Creating 48x48 icon..."
cat > icon48.svg << 'EOF'
<svg width="48" height="48" xmlns="http://www.w3.org/2000/svg">
  <rect width="48" height="48" fill="#007acc"/>
  <text x="24" y="32" font-family="Arial" font-size="24" fill="white" text-anchor="middle">T</text>
</svg>
EOF

# Create 128x128 icon
echo "Creating 128x128 icon..."
cat > icon128.svg << 'EOF'
<svg width="128" height="128" xmlns="http://www.w3.org/2000/svg">
  <rect width="128" height="128" fill="#007acc"/>
  <text x="64" y="84" font-family="Arial" font-size="64" fill="white" text-anchor="middle">T</text>
</svg>
EOF

echo "Placeholder SVG icons created. Install a tool like 'rsvg-convert' or use an online converter to generate PNG files."