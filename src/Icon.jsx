import React from 'react'

const icons={
 Media:'M3 4H21V20H3ZM3 16L9 10L15 16L18 13L21 16M16 8H17',
 Beranda:'M3 10L12 3L21 10V21H15V14H9V21H3Z',
 Anggota:'M15 21V18Q15 14 8.5 14T2 18V21M12 7A3.5 3.5 0 1 1 5 7A3.5 3.5 0 1 1 12 7M16 4Q22 7 16 10M17 14Q22 15 22 20',
 Acara:'M3 6H21V21H3ZM7 3V8M17 3V8M3 11H21M7 15H9M14 15H16',
 Profil:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21V19C4 12 20 12 20 19V21Z',
 suka:'M12 21L3 12C-2 4 7 0 12 7C17 0 26 4 21 12Z',
 komentar:'M21 11A9 8 0 1 1 4 15L3 21L9 19M21 11A9 8 0 0 0 3 11',
 gelap:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',
 terang:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M20 4L18 6M6 18L4 20'
}
export default function Icon({name}){return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" fill="none"><path d={icons[name]}/></svg>}
