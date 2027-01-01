package br.com.pointel.qin_sunset.swap;

/** Named string constants shared with QinSunset clients. */
public enum QinConstants {

    DevTools("DevTools"),

    QinBases("QinBases"),

    QinBaseSelected("QinBaseSelected"),

    QinSetup("QinSetup"),

    LangPtBr("pt-BR");

    private final String value;

    private QinConstants(String value) {
        this.value = value;
    }

    /**
     * Returns the string represented by this constant.
     *
     * @return the configured string value
     */
    public String getValue() {
        return value;
    }

}
