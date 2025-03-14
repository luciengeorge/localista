import Mustache from 'mustache'

Mustache.tags = ['[[', ']]']
Mustache.escape = text => text

export {Mustache}
