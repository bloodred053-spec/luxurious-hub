UPDATE settings SET value='Buythinks.com' WHERE key='store_name' AND lower(value)='luxurious hub';
UPDATE settings SET value=replace(value,'Luxurious Hub','Buythinks.com') WHERE key='about_text';
