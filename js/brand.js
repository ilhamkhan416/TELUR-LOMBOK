const BRAND_ASSETS = {
  logoSvg: `
    <svg width="34" height="34" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="3" y="20" width="30" height="11" rx="4" fill="#E8D3B0" stroke="#A67C52" stroke-width="1.5"/>
      <ellipse cx="13" cy="15" rx="5.5" ry="7.5" transform="rotate(-10 13 15)" fill="#FDE68A" stroke="#B45309" stroke-width="1.5"/>
      <ellipse cx="23" cy="15" rx="5.5" ry="7.5" transform="rotate(10 23 15)" fill="#FFFBEB" stroke="#B45309" stroke-width="1.5"/>
    </svg>
  `,

  eggColors: {
    "tray-brown": "#C68B59",
    "brown-pack": "#B87A4B",
    "kampung": "#F7F3E8",
    "duck": "#BCE3D8",
    "salted": "#E6F0EC",
    "quail": "#EDE4D3",
    "omega": "#E8B86D"
  },

  renderEggIllustration(type) {
    const fill = this.eggColors[type] || "#DFB17B";
    return `
      <svg width="76" height="62" viewBox="0 0 80 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="40" cy="52" rx="26" ry="7" fill="#E9E2D4"/>
        <ellipse cx="26" cy="34" rx="11" ry="15" transform="rotate(-12 26 34)" fill="${fill}" stroke="#A37A56" stroke-width="1.5"/>
        <ellipse cx="40" cy="31" rx="11" ry="15" fill="${fill}" stroke="#A37A56" stroke-width="1.5"/>
        <ellipse cx="54" cy="34" rx="11" ry="15" transform="rotate(12 54 34)" fill="${fill}" stroke="#A37A56" stroke-width="1.5"/>
      </svg>
    `;
  }
};
