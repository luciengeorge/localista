import Mustache from 'mustache'

Mustache.escape = text => text
Mustache.tags = ['[[', ']]']

export {Mustache}
