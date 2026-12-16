/* --------------------------------------------------------------------------
   The logo: a red "ct" sticker slapped over a little pile of stickers (a
   sunflower seal, a green starburst, a blue tile) in the site's Riso inks.
   Same drawing as public/favicon.svg; here each sticker is its own group so
   the pile can fan out when the brand pill is hovered (room.css, "logo").
   -------------------------------------------------------------------------- */

const STAR =
  '412,8 433,54 482,42 466,90 508,116 462,136 472,186 424,166 396,206 378,158 328,162 354,118 320,82 370,72 380,22';

export default function Logo({ size = 28 }) {
  return (
    <svg className="rr-logo" viewBox="0 0 512 512" width={size} height={size} aria-hidden="true" focusable="false">
      <g className="rr-logo-seal">
        <g transform="rotate(-14 112 116)">
          <circle cx="112" cy="116" r="104" fill="#ffffff" />
          <circle cx="112" cy="116" r="90" fill="#ffb511" />
          <circle cx="112" cy="116" r="62" fill="none" stroke="#1d1d1b" strokeWidth="9" strokeDasharray="16 13" />
        </g>
      </g>
      <g className="rr-logo-star">
        <g transform="rotate(12 412 104)">
          <polygon points={STAR} fill="#ffffff" stroke="#ffffff" strokeWidth="22" strokeLinejoin="round" />
          <polygon points={STAR} fill="#00a95c" />
        </g>
      </g>
      <g className="rr-logo-tile">
        <g transform="rotate(16 404 404)">
          <rect x="316" y="316" width="176" height="176" rx="40" fill="#ffffff" />
          <rect x="330" y="330" width="148" height="148" rx="30" fill="#3255a4" />
          <circle cx="436" cy="372" r="16" fill="#ffffff" />
        </g>
      </g>
      <g className="rr-logo-front">
        <g transform="rotate(-6 256 262)">
          <rect x="84" y="90" width="356" height="356" rx="82" fill="#1d1d1b" />
          <rect x="68" y="74" width="356" height="356" rx="82" fill="#ffffff" />
          <rect x="86" y="92" width="320" height="320" rx="66" fill="#f15060" />
          <g transform="translate(246 252) scale(1.12) translate(-256 -259)" fill="#ffffff">
            <path
              transform="translate(114.31 348.07) scale(0.25575 -0.25575)"
              d="M303 -10Q233 -10 180.5 16.5Q128 43 99.0 91.5Q70 140 70 206V344Q70 411 99.0 459.0Q128 507 180.5 533.5Q233 560 303 560Q407 560 469.0 506.5Q531 453 534 361H409Q406 404 378.5 427.5Q351 451 303 451Q253 451 224.0 423.5Q195 396 195 345V206Q195 155 224.0 127.0Q253 99 303 99Q351 99 378.5 122.5Q406 146 409 189H534Q531 97 469.0 43.5Q407 -10 303 -10Z"
            />
            <path
              transform="translate(244.49 348.07) scale(0.25575 -0.25575)"
              d="M360 0Q281 0 236.5 44.0Q192 88 192 165V437H43V550H192V705H318V550H529V437H318V165Q318 113 369 113H519V0Z"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}
