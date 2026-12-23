import React from 'react'

export default function Avatar({name}){return <span className="avatar" aria-hidden="true">{name.split(' ').slice(0,2).map(w=>w[0]).join('')}</span>}
