/** The first night at home: the ward on the left, the patient on the right, one thread between them. */
export function Scene() {
  return (
    <svg className="scene" viewBox="0 0 1440 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <radialGradient id="lamp" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity=".75" />
          <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="screen" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#8ff0d3" stopOpacity=".5" />
          <stop offset="1" stopColor="#8ff0d3" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* sky and town */}
      <g fill="#e9f5ef">
        {[
          [610, 70],
          [700, 130],
          [760, 50],
          [830, 105],
          [655, 185],
          [885, 60],
          [735, 215],
          [560, 135],
        ].map(([x, y], i) => (
          <circle
            key={i}
            className="star"
            style={{ animationDelay: `${i * 0.7}s` }}
            cx={x}
            cy={y}
            r={i % 3 ? 1.8 : 2.8}
          />
        ))}
      </g>
      <circle cx="800" cy="165" r="34" fill="#f4e7c8" />
      <circle cx="786" cy="156" r="31" fill="#0c2a26" />
      <path d="M500 470q110-90 220-50t240-20v160H500z" fill="#123a34" />
      <g fill="#0a2420">
        <path d="M590 452v-46l22-16 22 16v46zM650 440v-70h34v70zM700 442v-38l20-15 20 15v38zM762 436v-56h30v56zM812 446v-42l22-17 22 17v42z" />
      </g>
      <g fill="#ffcf8a">
        {[
          [606, 418],
          [660, 384],
          [660, 404],
          [715, 414],
          [771, 392],
          [828, 416],
        ].map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="10" height="11" />
        ))}
      </g>

      {/* ward */}
      <path d="M0 40h470v520H0z" fill="#1c5046" />
      <path d="M0 470h470v90H0z" fill="#123a34" />
      <g>
        <rect x="40" y="90" width="130" height="150" rx="6" fill="#0c2a26" />
        <path d="M105 90v150M40 165h130" stroke="#3d7f70" strokeWidth="5" />
        <circle cx="78" cy="126" r="2" fill="#fff" />
        <circle cx="140" cy="200" r="2" fill="#fff" />
      </g>
      <circle cx="318" cy="288" r="190" fill="url(#screen)" />
      <g>
        <path d="M120 470c0-92 34-138 88-138s88 46 88 138z" fill="#2f9a85" />
        <path d="M192 300h34v38l-17 16-17-16z" fill="#8d5a3b" />
        <ellipse cx="209" cy="272" rx="38" ry="44" fill="#a66d49" />
        <path
          d="M166 274c-8-52 18-74 48-72 34 2 46 30 36 62-14-6-24-16-28-26-12 14-30 20-46 22-2 18 2 30 8 42-10-4-16-14-18-28z"
          fill="#231815"
        />
        <circle cx="222" cy="272" r="3.4" fill="#231815" />
        <circle cx="200" cy="272" r="3.4" fill="#231815" />
        <path d="M203 292q9 7 18 0" stroke="#5d3422" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M262 400q36 26 74 26" stroke="#2f9a85" strokeWidth="34" fill="none" strokeLinecap="round" />
        <circle cx="344" cy="427" r="15" fill="#a66d49" />
      </g>
      <g>
        <rect x="306" y="236" width="146" height="112" rx="9" fill="#07201c" />
        <rect x="315" y="245" width="128" height="94" rx="4" fill="#0f463b" />
        <path d="M372 348h16v56h-16z" fill="#07201c" />
        <rect x="325" y="256" width="58" height="8" rx="4" fill="#a9d3c5" />
        <path d="M326 292h34" stroke="#a9d3c5" strokeWidth="3" />
        <path d="M336 283l12 18m0-18l-12 18" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
        <path className="gap" d="M362 292q18-15 36 0q-18 15-36 0z" fill="#f07b50" />
        <g className="sewn">
          <path d="M362 292h36" stroke="#a9d3c5" strokeWidth="3" />
          <path d="M374 283l12 18m0-18l-12 18" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
        </g>
        <path d="M400 292h32" stroke="#a9d3c5" strokeWidth="3" />
        <rect x="326" y="314" width="100" height="6" rx="3" fill="#2b6b5d" />
        <rect x="326" y="325" width="70" height="6" rx="3" fill="#2b6b5d" />
      </g>
      <path d="M0 404h470v22H0z" fill="#c98f5f" />
      <path d="M20 426h20v110H20zM420 426h20v110h-20z" fill="#9b683f" />
      <path
        className="steam"
        d="M58 364q-8-10 0-18t0-18M72 364q-8-10 0-18t0-18"
        stroke="#e9f5ef"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        opacity=".5"
      />
      <g>
        <rect x="44" y="374" width="42" height="30" rx="5" fill="#f3ece0" />
        <path d="M86 380q16 2 0 18" stroke="#f3ece0" strokeWidth="5" fill="none" />
      </g>

      {/* home */}
      <path d="M970 40h470v520H970z" fill="#4a3557" />
      <path d="M970 470h470v90H970z" fill="#35263f" />
      <g>
        <rect x="1010" y="86" width="116" height="136" rx="6" fill="#0c2a26" />
        <path d="M1068 86v136M1010 154h116" stroke="#7a5c8c" strokeWidth="5" />
        <path d="M1000 78h136v12h-136z" fill="#7a5c8c" />
      </g>
      <circle cx="1348" cy="230" r="210" fill="url(#lamp)" />
      <path d="M1344 250v230" stroke="#241a2c" strokeWidth="9" />
      <path d="M1302 256l22-74h50l22 74z" fill="#ffd08a" />
      <path d="M1312 480h66v10h-66z" fill="#241a2c" />
      <g>
        <rect x="1180" y="112" width="84" height="64" rx="4" fill="#f3ece0" />
        <path d="M1188 168l22-28 16 17 12-11 18 22z" fill="#7fb0a3" />
      </g>
      {/* patient */}
      <path d="M1096 330c0-26 20-42 46-42h84c26 0 46 16 46 42v160h-176z" fill="#c9553a" />
      <path d="M1072 392c0-18 34-22 40 0v98h-40zM1256 392c6-22 40-18 40 0v98h-40z" fill="#dd6a4b" />
      <path d="M1122 470c0-88 22-124 62-124s62 36 62 124z" fill="#f0b557" />
      <path d="M1168 310h32v36l-16 14-16-14z" fill="#d79b72" />
      <ellipse cx="1184" cy="284" rx="35" ry="41" fill="#e8b088" />
      <path
        d="M1148 280c-6-44 18-60 40-58 28 0 40 20 34 52-8-8-12-16-14-24-18 10-40 8-52 10-2 8-4 14-8 20z"
        fill="#6d6a75"
      />
      <circle cx="1174" cy="288" r="3.2" fill="#2a211f" />
      <circle cx="1194" cy="288" r="3.2" fill="#2a211f" />
      <path d="M1176 305q8 5 15 0" stroke="#8c4d35" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path
        d="M1140 402q-20 44 24 48h30"
        stroke="#e8b088"
        strokeWidth="24"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M1150 449q10 4 34 3" stroke="#fbfdfc" strokeWidth="27" fill="none" />
      <path
        d="M1156 441l8 16m0-16l-8 16M1170 441l8 16m0-16l-8 16"
        stroke="#3f35c8"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="1122" cy="396" r="82" fill="url(#screen)" />
      <path d="M1232 404q-6 46-48 26" stroke="#f0b557" strokeWidth="26" fill="none" strokeLinecap="round" />
      <g transform="rotate(-10 1124 396)">
        <rect x="1098" y="358" width="50" height="80" rx="8" fill="#12201d" />
        <rect x="1103" y="364" width="40" height="66" rx="4" fill="#bfeadd" />
        <circle cx="1123" cy="386" r="10" fill="#a66d49" />
        <path d="M1108 414c2-14 28-14 30 0z" fill="#2f9a85" />
        <path d="M1113 384c0-14 20-14 20 0-6-4-14-4-20 0z" fill="#231815" />
      </g>
      <path d="M1096 490h20v28h-20zM1252 490h20v28h-20z" fill="#241a2c" />

      {/* the thread */}
      <path
        className="thread-line"
        d="M452 292C560 250 560 360 660 318S800 250 880 316s150 80 214 76"
        fill="none"
        stroke="#bdb6ff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="16 13"
      />
    </svg>
  );
}
