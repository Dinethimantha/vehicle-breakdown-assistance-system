import "./LoadingScreen.css";

function LoadingScreen() {
    return (
        <div className="vehicle-loading-screen">
            <div className="garage-background">
                <div className="garage-light garage-light-left"></div>
                <div className="garage-light garage-light-right"></div>

                <div className="garage-top">
                    <img
                        src="/images/vehicle-assist-logo.png"
                        alt="Vehicle Assist Logo"
                        className="loading-logo"
                    />

                    <div className="garage-sign">
                        <span className="garage-sign-icon">⚙</span>
                        VEHICLE <span>ASSIST</span>
                    </div>

                    <div className="garage-sign-line"></div>
                    <p>24/7 BREAKDOWN SUPPORT</p>
                </div>

                <div className="garage-scene">
                    <div className="garage-wall-line wall-line-one"></div>
                    <div className="garage-wall-line wall-line-two"></div>

                    <div className="garage-tool tool-one">🔧</div>
                    <div className="garage-tool tool-two">⚙</div>

                    <div className="garage-floor">
                        <div className="floor-line"></div>
                        <div className="floor-line floor-line-two"></div>
                    </div>

                    <div className="loading-car">
                        <svg
                            viewBox="0 0 440 190"
                            className="loading-car-svg"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <ellipse
                                cx="220"
                                cy="166"
                                rx="185"
                                ry="13"
                                fill="#000000"
                                opacity="0.45"
                            />

                            <path
                                d="M48 128 L64 105 Q77 94 112 88 L151 43 Q165 27 192 27 L275 27 Q297 27 316 48 L351 91 L383 103 Q399 111 405 130 L405 148 Q405 158 393 158 L45 158 Q34 158 34 146 L34 137 Q34 129 48 128Z"
                                fill="#087F5B"
                                stroke="#20C997"
                                strokeWidth="4"
                            />

                            <path
                                d="M128 85 L158 48 Q167 38 187 38 L215 38 L215 85Z"
                                fill="#B9DCCB"
                                stroke="#173D34"
                                strokeWidth="4"
                            />

                            <path
                                d="M229 38 L273 38 Q289 38 302 53 L326 85 L229 85Z"
                                fill="#B9DCCB"
                                stroke="#173D34"
                                strokeWidth="4"
                            />

                            <path
                                d="M219 38 L219 87"
                                stroke="#173D34"
                                strokeWidth="5"
                            />

                            <path
                                d="M56 119 L104 110 L119 120 L111 132 L45 132Z"
                                fill="#F28C38"
                            />

                            <path
                                d="M351 111 L385 121 L395 137 L354 137Z"
                                fill="#F28C38"
                            />

                            <path
                                d="M38 143 L405 143"
                                stroke="#F8F5EC"
                                strokeWidth="3"
                                opacity="0.6"
                            />

                            <path
                                d="M150 105 L292 105"
                                stroke="#F28C38"
                                strokeWidth="4"
                                strokeLinecap="round"
                            />

                            <circle cx="113" cy="148" r="32" fill="#151B19" />
                            <circle cx="113" cy="148" r="19" fill="#89938D" />
                            <circle cx="113" cy="148" r="8" fill="#263B33" />

                            <circle cx="333" cy="148" r="32" fill="#151B19" />
                            <circle cx="333" cy="148" r="19" fill="#89938D" />
                            <circle cx="333" cy="148" r="8" fill="#263B33" />

                            <path
                                d="M103 148 L123 148 M113 138 L113 158 M323 148 L343 148 M333 138 L333 158"
                                stroke="#DCEFE2"
                                strokeWidth="3"
                                strokeLinecap="round"
                            />
                        </svg>

                        <div className="car-light-glow"></div>
                    </div>

                    <div className="garage-floor-glow"></div>
                </div>

                <div className="loading-content">
                    <h1>
                        VEHICLE <span>ASSIST</span>
                    </h1>

                    <p className="loading-tagline">
                        YOUR JOURNEY, OUR RESPONSIBILITY
                    </p>

                    <div className="loading-status">
                        <span className="loading-dot"></span>
                        Preparing your assistance...
                    </div>

                    <div className="loading-progress">
                        <div className="road-car">
                            <div className="road-car-body">
                                <div className="road-car-window"></div>
                                <div className="road-car-window road-car-window-two"></div>
                                <div className="road-car-front"></div>
                                <div className="road-car-light"></div>
                            </div>

                            <div className="road-wheel road-wheel-one"></div>
                            <div className="road-wheel road-wheel-two"></div>
                        </div>
                    </div>

                    <p className="loading-bottom-text">
                        PROFESSIONAL SUPPORT. ANYTIME. ANYWHERE.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default LoadingScreen;