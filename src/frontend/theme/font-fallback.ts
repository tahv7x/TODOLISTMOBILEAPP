/**
 * FALLBACK: Use this file if @expo-google-fonts/poppins is NOT installed.
 * It loads Poppins from Google Fonts CDN via expo-font.
 * 
 * Replace the font imports in app/_layout.tsx with:
 * import { useFonts } from 'expo-font';
 * 
 * And replace the font object with the one below.
 */

// This is not actual code — it's a reference.
// The app/_layout.tsx already handles the case where fonts fail to load
// by checking: if (!fontsLoaded && !fontError) { return null; }
// So if the package is missing, the app will show a blank screen.

export {};
