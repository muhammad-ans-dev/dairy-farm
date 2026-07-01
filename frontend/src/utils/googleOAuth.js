export const getGoogleOriginErrorMessage = () => {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'this site';
  return `Google sign-in is blocked for ${origin}. Add this exact URL as an authorized JavaScript origin in Google Cloud Console.`;
};
