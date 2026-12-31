import "./Loader.css";

const Loader = ({ fullScreen = false }) => {
    return (
        <div
            className={
                fullScreen
                    ? "vouchr-loader-overlay"
                    : "vouchr-loader-container"
            }
        >
            <div className="vouchr-loader-card">
                <svg
                    className="vouchr-loader"
                    viewBox="380 388 832 832"
                    role="img"
                    aria-label="Loading Vouchr"
                >
                    <defs>
                        <mask
                            id="vreveal"
                            maskUnits="userSpaceOnUse"
                            x="380"
                            y="388"
                            width="832"
                            height="832"
                        >
                            <path
                                className="v-draw"
                                d="M622 613 L797 1000 L985 613"
                            />
                        </mask>
                    </defs>

                    <circle
                        className="glow"
                        cx="796"
                        cy="804"
                        r="440"
                    />

                    <circle
                        className="disc"
                        cx="796"
                        cy="804"
                        r="416"
                    />

                    <path
                        className="v"
                        mask="url(#vreveal)"
                        d="M590 613 L655 613 L797 980 L929.1 638.6 A40 40 0 0 1 966.4 613 L1004 613 L837.9 1032.5 A44 44 0 0 1 756.1 1032.5 Z"
                    />

                    <path
                        className="star s1"
                        d="M1030 522 C1032 560 1042 580 1090 582 C1042 584 1032 604 1030 642 C1028 604 1018 584 970 582 C1018 580 1028 560 1030 522 Z"
                    />

                    <path
                        className="star s2"
                        d="M1071 523 C1072 536 1075 541 1091 543 C1075 545 1072 550 1071 563 C1070 550 1067 545 1051 543 C1067 541 1070 536 1071 523 Z"
                    />
                </svg>
            </div>
        </div>
    );
};

export default Loader;