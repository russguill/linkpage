// Settings for the page. Change these, commit, and the site redeploys.
export const OWNER = 'Russ';
export const PLACE = 'Lincoln, NE';
export const LAT = 40.8136;
export const LON = -96.7026;
export const TIME_ZONE = 'America/Chicago';
export const RADAR_STATION = 'KOAX'; // Omaha/Valley, covers Lincoln

export const weatherStarUrl = (kiosk: boolean) => {
    const params = new URLSearchParams({
        latLonQuery: PLACE,
        latLon: JSON.stringify({ lat: LAT, lon: LON }),
    });
    if (kiosk) params.set('kiosk', 'true');
    return `https://weatherstar.netbymatt.com/?${params}`;
};
