const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Returns the YYYY-MM-DD calendar date string in Asia/Kolkata (+05:30).
 */
function getISTDateString(date = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: IST_TIMEZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(date);
}

/**
 * Returns UTC Date boundaries [start, end] for a given YYYY-MM-DD date in Asia/Kolkata (+05:30).
 * Defaults to today in IST when dateStr is omitted.
 */
function getISTDayRange(dateStr) {
    const targetDate = dateStr || getISTDateString(new Date());
    return {
        dateStr: targetDate,
        start: new Date(`${targetDate}T00:00:00.000+05:30`),
        end: new Date(`${targetDate}T23:59:59.999+05:30`)
    };
}

/**
 * Parses startDate / endDate query parameters using Asia/Kolkata (+05:30) day boundaries
 * when YYYY-MM-DD strings are supplied.
 */
function parseISTDateRange(startDate, endDate) {
    let start = null;
    let end = null;

    if (startDate) {
        const s = String(startDate).trim();
        start = /^\d{4}-\d{2}-\d{2}$/.test(s)
            ? new Date(`${s}T00:00:00.000+05:30`)
            : new Date(s);
        if (isNaN(start.getTime())) {
            throw new Error(`Invalid startDate: ${startDate}`);
        }
    }

    if (endDate) {
        const e = String(endDate).trim();
        end = /^\d{4}-\d{2}-\d{2}$/.test(e)
            ? new Date(`${e}T23:59:59.999+05:30`)
            : new Date(e);
        if (isNaN(end.getTime())) {
            throw new Error(`Invalid endDate: ${endDate}`);
        }
    }

    return { start, end };
}

module.exports = {
    IST_TIMEZONE,
    getISTDateString,
    getISTDayRange,
    parseISTDateRange
};
