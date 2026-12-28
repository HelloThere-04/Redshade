# Draws the thank-you icon: the normal icon as a glowing ember.
import cairocffi as c, math, random
S=1024
def draw(path):
    s=c.ImageSurface(c.FORMAT_RGB24,S,S); x=c.Context(s)
    g=c.RadialGradient(512,600,60,512,600,820); g.add_color_stop_rgb(0,.24,.045,.02); g.add_color_stop_rgb(.55,.10,.025,.02); g.add_color_stop_rgb(1,.035,.02,.022); x.set_source(g); x.paint()
    g=c.RadialGradient(512,512,280,512,512,470); g.add_color_stop_rgba(0,1,.32,.06,.55); g.add_color_stop_rgba(1,1,.2,.03,0); x.set_source(g); x.paint()
    g=c.LinearGradient(330,240,700,800); g.add_color_stop_rgb(0,1,.80,.42); g.add_color_stop_rgb(.42,1,.47,.12); g.add_color_stop_rgb(1,.86,.09,.03); x.arc(512,512,300,0,2*math.pi); x.set_source(g); x.fill()
    x.set_source_rgb(.10,.03,.025)
    for y,a,b in ((420,328,696),(512,293,731),(604,368,656)):
        x.new_sub_path(); x.arc(a+19,y,19,math.pi/2,1.5*math.pi); x.arc(b-19,y,19,-math.pi/2,math.pi/2); x.close_path(); x.fill()
    for px,py,r,a in ((690,205,15,.95),(770,285,9,.8),(620,128,9,.75),(735,120,6,.6),(835,205,6,.55),(560,178,6,.6)):
        g=c.RadialGradient(px,py,0,px,py,r*3); g.add_color_stop_rgba(0,1,.5,.12,.5*a); g.add_color_stop_rgba(1,1,.4,.1,0); x.set_source(g); x.arc(px,py,r*3,0,7); x.fill()
        x.set_source_rgba(1,.68,.3,a); x.arc(px,py,r,0,7); x.fill()
    s.write_to_png(path)
draw('App/Resources/Assets.xcassets/AppIconEmber.appiconset/icon.png')
