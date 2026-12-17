import { icons } from "./icons";
export function Tile({ name, color }) {
  const [Glyph, bg] = icons[name] || icons.Other;
  return (
    <span className="tile" style={{ backgroundColor: color || bg }}>
      <Glyph size={23} strokeWidth={1.8} />
    </span>
  );
}
export function Flower({ x = 0, y = 0, c = "#ffb89e", k = 1 }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + k + ")"}>
      <path
        d="M0 0Q6 -22 0 -46M2 -9Q-15 -10 -14 -26Q-1 -25 2 -9M3 -17Q16 -19 17 -32Q6 -30 3 -17"
        fill="#9cca87"
      />
      <g transform="translate(0 -45)" fill={c}>
        {Array.from({ length: 7 }, (_, i) => (
          <ellipse
            key={i}
            transform={"rotate(" + i * 51.4 + ")"}
            rx="5"
            ry="9"
            cy="-7"
          />
        ))}
        <circle r="5.7" fill="#ffcf55" />
      </g>
    </g>
  );
}
export function Cat({ night = false }) {
  return (
    <svg
      className="cat"
      viewBox="0 0 320 208"
      fill="none"
      stroke="#282638"
      strokeWidth="2.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <ellipse
        cx="169"
        cy="185"
        rx="138"
        ry="10"
        stroke="none"
        fill="#a0978d"
        opacity=".17"
      />
      <g strokeWidth="2.4">
        <Flower x={46} y={179} c="#fffdf3" k={0.85} />
        <Flower x={26} y={181} c="#ffad81" k={0.53} />
        <Flower x={277} y={182} c="#ffb86f" k={0.95} />
        <Flower x={300} y={185} c="#beb6ff" k={0.58} />
      </g>
      <path
        d="M197 179Q233 167 237 139C242 109 266 119 260 140Q248 185 200 183"
        fill="#fffaf0"
      />
      <path
        d="M239 134C240 113 267 112 259 141L238 135M234 150L254 155L247 164L230 157"
        fill="#383447"
        stroke="none"
      />
      <path
        d="M105 107C76 124 68 179 102 183Q165 191 219 182C240 172 225 123 203 106"
        fill="#6871e9"
      />
      <path d="M195 125C231 125 222 167 203 172L191 161" fill="#545acc" />
      <path
        d="M95 131Q116 147 149 136Q189 152 211 127L205 105H103Z"
        fill="#ffbe4d"
      />
      <path
        d="M88 73L88 30Q89 19 98 24L131 46Q148 40 171 44L200 19Q211 13 212 32L216 65Q239 98 208 118C181 137 104 135 84 111Q69 95 88 73Z"
        fill="#fffaf0"
      />
      <path
        d="M94 55L94 33L113 47M189 44L205 27L206 51"
        fill="#ffb19b"
        stroke="none"
      />
      <path
        d="M135 45Q138 61 143 58L146 44M153 44Q156 63 160 53L163 44"
        fill="#393446"
        stroke="none"
      />
      <g strokeWidth="3">
        <path d="M111 81Q118 92 126 81M176 80Q184 90 191 79M145 90Q151 98 155 90L145 90M150 94Q147 101 141 98M150 94Q154 101 159 98" />
        <path
          d="M86 91L62 86M87 98L65 102M215 86L235 80M215 94L238 97"
          strokeWidth="2.2"
        />
      </g>
      <g fill="#ffb59d" stroke="none">
        <ellipse cx="109" cy="97" rx="10" ry="5" />
        <ellipse cx="193" cy="95" rx="10" ry="5" />
      </g>
      <path
        d="M146 139Q117 119 72 120L81 174Q123 174 149 188Q168 176 212 179L224 122Q178 119 146 139Z"
        fill="#ffd269"
      />
      <path
        d="M147 139Q129 117 81 114L84 121Q123 124 147 139Q184 120 214 122L218 114Q174 115 147 139"
        fill="#fffaf0"
        strokeWidth="2.1"
      />
      <path d="M147 139L149 185M156 144Q179 133 202 132" strokeWidth="2" />
      <path
        d="M129 125L126 143L120 138L113 140L115 122"
        fill="#e36b54"
        strokeWidth="2"
      />
      <path
        d="M82 141C66 140 63 163 79 168Q101 166 97 153Q97 143 82 141ZM215 143C232 140 235 165 214 169Q197 170 199 155Q201 143 215 143Z"
        fill="#fffaf0"
      />
      <path
        d="M81 168L80 162M89 166L87 160M210 168L211 162M217 167L218 161"
        strokeWidth="2"
      />
      <g fill="#ffd35d" strokeWidth="2.3">
        <path d="M48 43Q51 58 61 59Q50 62 48 76Q45 61 35 59Q47 56 48 43M272 66Q273 80 284 81Q273 84 272 95Q269 83 258 82Q269 78 272 66" />
        {night ? (
          <path d="M260 10A22 22 0 1 0 284 37Q253 42 260 10" />
        ) : (
          <g>
            <circle cx="259" cy="32" r="15" />
            {Array.from({ length: 10 }, (_, i) => (
              <path
                key={i}
                transform={"rotate(" + 36 * i + " 259 32)"}
                d="M259 11v-5"
              />
            ))}
          </g>
        )}
      </g>
      <path
        d="M67 114l-9 -4m6 10 -10 -1M119 26l-5 -10m13 8 2 -11M240 102l8 3m-10 5 5 5"
        stroke="currentColor"
        strokeWidth="2.3"
      />
    </svg>
  );
}

export function Notebook() {
  return (
    <svg
      viewBox="0 0 158 114"
      className="bookArt"
      aria-hidden="true"
      stroke="#282638"
      strokeWidth="2.4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <g transform="rotate(-12 75 55)">
        <rect x="24" y="13" width="79" height="91" rx="7" fill="#fff9e9" />
        <rect x="24" y="8" width="79" height="90" rx="7" fill="#aaa6fa" />
        <path d="M38 9v88M47 98v13l6-4 6 3V98" fill="#ffae76" />
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d={"M31 " + (20 + 13 * i) + " q-15 -6 -12 5"}
            fill="none"
          />
        ))}
        <Flower x={70} y={79} c="#fffdf4" k={0.89} />
      </g>
      <g transform="rotate(26 121 66)">
        <path d="M117 20h12v64l-6 16-6-16Z" fill="#ffca58" />
        <path d="M117 83h12l-6 17Z" fill="#ffe5cd" />
        <path d="M121 94h4l-2 6Z" />
        <path d="M117 29v-9q6-8 12 0v9Z" fill="#ff9b96" />
      </g>
      <path
        d="M116 6v8m-11-4 4 6m34 46q1 11 10 12-9 1-10 12-2-11-11-12 9-1 11-12"
        fill="#ffd75e"
      />
    </svg>
  );
}
