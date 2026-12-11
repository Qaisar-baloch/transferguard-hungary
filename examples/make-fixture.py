"""Generate a small, entirely synthetic fixture archive to test the GTFS importer."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
files={
'stops.txt':'''stop_id,stop_name,location_type,parent_station
hub,"Example Central, Hungary",1,
p,Platform One,0,hub
p2,Platform Two,0,hub
orig,Feeder Origin,0,
dest,Example Destination,0,
wrong,Other Destination,0,
''',
'routes.txt':'''route_id,route_short_name
ra,18A
rb,40B
''',
'trips.txt':'''route_id,service_id,trip_id,trip_headsign,direction_id
ra,weekday,feed,Central,0
rb,weekday,connect,Example Destination,0
rb,weekday,next,Example Destination,0
rb,weekday,reverse,Opposite,1
rb,removed,excluded,Example Destination,0
rb,weekday,wrong,Other Destination,0
rb,special,added,Example Destination,0
''',
'calendar.txt':'''service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date
weekday,1,1,1,1,1,0,0,20261201,20261231
removed,1,1,1,1,1,0,0,20261201,20261231
''',
'calendar_dates.txt':'''service_id,date,exception_type
removed,20261211,2
special,20261211,1
''',
'stop_times.txt':'''trip_id,arrival_time,departure_time,stop_id,stop_sequence,pickup_type,drop_off_type
feed,23:50:00,23:50:00,orig,1,0,1
feed,24:01:00,24:01:00,p,2,1,0
connect,24:08:00,24:08:00,p2,1,0,1
connect,24:17:00,24:17:00,dest,2,1,0
next,24:28:00,24:28:00,p2,1,0,1
next,24:37:00,24:37:00,dest,2,1,0
reverse,24:20:00,24:20:00,p2,1,0,1
reverse,24:24:00,24:24:00,dest,2,1,0
excluded,24:10:00,24:10:00,p2,1,0,1
excluded,24:24:00,24:24:00,dest,2,1,0
wrong,24:15:00,24:15:00,p2,1,0,1
wrong,24:24:00,24:24:00,wrong,2,1,0
added,24:38:00,24:38:00,p2,1,0,1
added,24:47:00,24:47:00,dest,2,1,0
'''
}
with ZipFile(Path(__file__).with_name('synthetic-gtfs.zip'),'w',ZIP_DEFLATED) as z:
    for name,data in files.items(): z.writestr(name,data)
