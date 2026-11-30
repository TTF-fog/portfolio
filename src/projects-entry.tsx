import { Archive } from './archive'
import { mount } from './mount'

mount(<Archive initialProjectId={window.location.hash.slice(1)} />)
