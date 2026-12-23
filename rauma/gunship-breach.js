// A knocked-open handset. One event selects the whole exchange.
// Ground voices follow the Open World bank. IDs match the production script.
;(function(G){
'use strict'
const start=1611,lines=[
 ["Jari","Two walkers in!"], // 1611
 ["Veera","Get it off me!"], // 1612
 ["Leena","They got the door open!"], // 1613
 ["Eero","There's two of them!"], // 1614
 ["Veera","I only saw one!"], // 1615
 ["Jari","The other one's inside!"], // 1616
 ["Eero","They're through! Both of 'em!"], // 1617
 ["Leena","Get back from the door!"], // 1618
 ["Veera","Two walkers! In here!"], // 1619
 ["Leena","Walkers inside! Move!"], // 1620
 ["Leena","Runner inside!"], // 1621
 ["Jari","Where'd it go?"], // 1622
 ["Eero","One got past me!"], // 1623
 ["Veera","Oh God, it's fast!"], // 1624
 ["Jari","Runner! Runner!"], // 1625
 ["Leena","Behind you!"], // 1626
 ["Veera","It ran right past us!"], // 1627
 ["Eero","Get down!"], // 1628
 ["Jari","Runner's in! Heads down!"], // 1629
 ["Leena","Fast one! In here!"], // 1630
 ["Veera","It's on the roof!"], // 1631
 ["Jari","It's in! It's in!"], // 1632
 ["Jari","Jumper, upstairs!"], // 1633
 ["Eero","Get off the stairs!"], // 1634
 ["Eero","Came through the skylight!"], // 1635
 ["Veera","There's glass everywhere!"], // 1636
 ["Leena","Above you!"], // 1637
 ["Jari","It dropped right in!"], // 1638
 ["Eero","Jumper inside!"], // 1639
 ["Veera","It came through the roof!"], // 1640
 ["Jari","Swarm's through!"], // 1641
 ["Leena","Fall back! Fall back!"], // 1642
 ["Eero","They're pouring in!"], // 1643
 ["Veera","I can't shut it!"], // 1644
 ["Leena","Too many! Back up!"], // 1645
 ["Eero","Don't let go of me!"], // 1646
 ["Veera","They're all over him!"], // 1647
 ["Jari","Pull him clear!"], // 1648
 ["Leena","Swarm inside! Move!"], // 1649
 ["Jari","They're coming through together!"], // 1650
 ["Eero","Big one's through!"], // 1651
 ["Jari","He took the door off!"], // 1652
 ["Jari","Brute inside!"], // 1653
 ["Veera","He's still up!"], // 1654
 ["Leena","The door frame's gone!"], // 1655
 ["Eero","Get out of its way!"], // 1656
 ["Veera","He's got me pinned!"], // 1657
 ["Leena","Let go of her!"], // 1658
 ["Eero","Brute's in! Stand clear!"], // 1659
 ["Jari","Brute! Right through the door!"], // 1660
 ["Leena","Volatile inside!"], // 1661
 ["Eero","Get away from it!"], // 1662
 ["Jari","It's swelling up!"], // 1663
 ["Veera","Everybody down!"], // 1664
 ["Eero","Volatile! Right here!"], // 1665
 ["Leena","Get clear!"], // 1666
 ["Veera","That one's leaking!"], // 1667
 ["Jari","Don't get close!"], // 1668
 ["Jari","Volatile's through! Move!"], // 1669
 ["Leena","Volatile in here! Back up!"], // 1670
 ["Veera","Something's got my ankle!"], // 1671
 ["Eero","Down low! Down low!"], // 1672
 ["Jari","Crawler inside!"], // 1673
 ["Leena","Watch your feet!"], // 1674
 ["Eero","Under the bench!"], // 1675
 ["Veera","Get it off my leg!"], // 1676
 ["Leena","It got under the door!"], // 1677
 ["Jari","On the floor!"], // 1678
 ["Eero","Crawler's in! Look down!"], // 1679
 ["Veera","It's crawling between us!"], // 1680
 ["Jari","Plated one's through!"], // 1681
 ["Eero","Those rounds just bounced!"], // 1682
 ["Eero","It's got armour!"], // 1683
 ["Leena","Don't let it past!"], // 1684
 ["Leena","Plated one inside!"], // 1685
 ["Veera","Why won't it drop?"], // 1686
 ["Veera","It's still coming!"], // 1687
 ["Jari","It's wearing plates!"], // 1688
 ["Jari","Armour! Inside!"], // 1689
 ["Leena","The one in plates got in!"], // 1690
 ["Eero","Big Boy! The wall!"], // 1691
 ["Leena","Everybody out!"], // 1692
 ["Jari","Big Boy's through!"], // 1693
 ["Veera","The ceiling's falling!"], // 1694
 ["Leena","The whole wall's coming in!"], // 1695
 ["Eero","Run!"], // 1696
 ["Veera","Oh God, he's here!"], // 1697
 ["Jari","Get out! Get out!"], // 1698
 ["Jari","Big Boy! We're coming down!"], // 1699
 ["Leena","The roof's going! Run!"], // 1700
 ["Eero","It went right over us!"], // 1701
 ["Veera","It's in the middle!"], // 1702
 ["Veera","It jumped the rail!"], // 1703
 ["Leena","Clear the floor!"], // 1704
 ["Jari","Leaper inside!"], // 1705
 ["Eero","Right over our heads!"], // 1706
 ["Leena","It jumped right in!"], // 1707
 ["Jari","Behind the line!"], // 1708
 ["Veera","Leaper! In here!"], // 1709
 ["Eero","It leapt over the barricade!"], // 1710
 ["Veera","Get it off! Get it off!"], // 1711
 ["Eero","Aaargh! My arm!"], // 1712
 ["Jari","Aagh! Get off me!"], // 1713
 ["Leena","No! Get away from him!"], // 1714
 ["Veera","Did it bite me? No, no, no!"], // 1715
 ["Eero","Is that a bite? Oh, God."], // 1716
 ["Jari","It bit me… it bit me…"], // 1717
 ["Leena","Let me see your hand!"], // 1718
 ["Veera","Help! Please!"], // 1719
 ["Eero","Aah! Get back!"], // 1720
 ["Jari","Get it off my back!"], // 1721
 ["Leena","Grab his coat! Pull!"], // 1722
 ["Veera","Aah! No!"], // 1723
 ["Eero","Get up! Come on!"], // 1724
 ["Jari","Aaargh!"], // 1725
 ["Leena","Stay with me. Look at me!"], // 1726
 ["Leena","They're inside!"], // 1727
 ["Jari","Get everyone back!"], // 1728
 ["Jari","Breach! Breach!"], // 1729
 ["Veera","Oh God, it's got her!"], // 1730
 ["Veera","There's one in here!"], // 1731
 ["Leena","Down! Get down!"], // 1732
 ["Eero","We're breached!"], // 1733
 ["Jari","Give me a hand!"], // 1734
 ["Veera","It got in behind me!"], // 1735
 ["Eero","Keep clear!"], // 1736
 ["Leena","It's through!"], // 1737
 ["Veera","Oh, please, no!"], // 1738
 ["Jari","They're in!"], // 1739
 ["Eero","Get them off me!"], // 1740
 ["Eero","Inside! Inside!"], // 1741
 ["Leena","Move back!"], // 1742
 ["Veera","I think it got me!"], // 1743
 ["Mira","Let me see. Keep still."], // 1744
 ["Jari","I've got blood on me!"], // 1745
 ["Mira","Look at me. You're still here."], // 1746
 ["Eero","We need a medic!"], // 1747
 ["Mira","I've got them. Hold the door!"], // 1748
 ["Leena","Someone's down!"], // 1749
 ["Mira","Still breathing. Give me room!"], // 1750
 ["Jari","One's on the truck!"], // 1751
 ["Veera","It's in the back!"], // 1752
 ["Leena","They're inside the cab!"], // 1753
 ["Eero","Keep us moving!"], // 1754
 ["Eero","Something came through the glass!"], // 1755
 ["Jari","Get it out!"], // 1756
 ["Veera","It's in here with us!"], // 1757
 ["Leena","Hold on!"], // 1758
 ["Jari","They got on board!"], // 1759
 ["Veera","It's climbing in!"], // 1760
 ["Overwatch","Breach at Alpha!"], // 1761
 ["Overwatch","Alpha, they're inside!"], // 1762
 ["Overwatch","Alpha's been breached!"], // 1763
 ["Overwatch","Breach at Bravo!"], // 1764
 ["Overwatch","Bravo, they're inside!"], // 1765
 ["Overwatch","Bravo's been breached!"], // 1766
 ["Overwatch","Breach at Charlie!"], // 1767
 ["Overwatch","Charlie, they're inside!"], // 1768
 ["Overwatch","Charlie's been breached!"], // 1769
 ["Leena","This is all of us!"], // 1770
 ["Eero","Keep fighting!"], // 1771
 ["Veera","There's nowhere left to go!"], // 1772
 ["Jari","Stay behind me!"], // 1773
 ["Eero","They get in again, we're done!"], // 1774
 ["Leena","Eyes on the door!"], // 1775
 ["Jari","Last line!"], // 1776
 ["Veera","Don't leave us!"], // 1777
 ["Leena","We're almost out of people!"], // 1778
 ["Eero","We can't take another one!"], // 1779
 ["Leena","We've lost the door! Run!"], // 1780
 ["Veera","Please, can you hear me?"], // 1781
 ["Eero","Oh, no. They're in."], // 1782
 ["Jari","Get out the back! Go!"], // 1783
 ["Leena","Don't wait for me!"], // 1784
 ["Veera","No, please! No!"], // 1785
 ["Jari","Overwatch, we're cut off!"], // 1786
 ["Eero","Is anybody still there?"], // 1787
 ["Eero","Door held! Keep it shut!"], // 1788
 ["Leena","Brace caught it!"], // 1789
 ["Jari","We're holding!"], // 1790
 ["Veera","It didn't get in!"], // 1791
 ["Leena","Door's shut. Check everyone."], // 1792
 ["Eero","Sound off. Who's hurt?"], // 1793
 ["Veera","Whose blood is this?"], // 1794
 ["Jari","Stay down. I'm checking."], // 1795
 ["Leena","If you can hear me, answer."], // 1796
 ["Eero","I had his hand."], // 1797
 ["Veera","I can't stop shaking."], // 1798
 ["Jari","Quiet. I'm listening."], // 1799
 ["Veera","Aaaah!"], // 1800
 ["Eero","Aaargh!"], // 1801
 ["Jari","Ah! Aaargh!"], // 1802
 ["Leena","Aah!"], // 1803
 ["Veera","Noooo!"], // 1804
 ["Eero","Oh, God!"], // 1805
 ["Jari","Get off!"], // 1806
 ["Leena","No!"], // 1807
]
const scenes={
 walker:[[1611,1612],[1613,1614],[1615,1616],[1617,1618],[1619],[1620]],
 runner:[[1621,1622],[1623,1624],[1625,1626],[1627,1628],[1629],[1630]],
 jumper:[[1631,1632],[1633,1634],[1635,1636],[1637,1638],[1639],[1640]],
 swarm:[[1641,1642],[1643,1644],[1645,1646],[1647,1648],[1649],[1650]],
 brute:[[1651,1652],[1653,1654],[1655,1656],[1657,1658],[1659],[1660]],
 volatile:[[1661,1662],[1663,1664],[1665,1666],[1667,1668],[1669],[1670]],
 crawler:[[1671,1672],[1673,1674],[1675,1676],[1677,1678],[1679],[1680]],
 plated:[[1681,1682],[1683,1684],[1685,1686],[1687,1688],[1689],[1690]],
 giant:[[1691,1692],[1693,1694],[1695,1696],[1697,1698],[1699],[1700]],
 leaper:[[1701,1702],[1703,1704],[1705,1706],[1707,1708],[1709],[1710]],
 bite:[[1717]],
 panic:[[1711],[1712],[1713],[1714],[1715],[1716],[1718],[1719],[1720],[1721],[1722],[1723],[1724],[1725],[1726]],
 inside:[[1727,1728],[1729,1730],[1731,1732],[1733,1734],[1735,1736],[1737,1738],[1739,1740],[1741,1742]],
 ward:[[1743,1744],[1745,1746],[1747,1748],[1749,1750]],
 convoy:[[1751,1752],[1753,1754],[1755,1756],[1757,1758],[1759],[1760]],
 alpha:[[1761],[1762],[1763]],
 bravo:[[1764],[1765],[1766]],
 charlie:[[1767],[1768],[1769]],
 critical:[[1770,1771],[1772,1773],[1774,1775],[1776,1777],[1778],[1779]],
 last:[[1780],[1781],[1782],[1783],[1784],[1785],[1786],[1787]],
 brace:[[1788],[1789],[1790],[1791]],
 quiet:[[1792],[1793],[1794],[1795],[1796],[1797],[1798],[1799]],
 shock:[[1800],[1801],[1802],[1803],[1804],[1805],[1806],[1807]],
}
const types=["walker","runner","jumper","swarm","brute","volatile","crawler","plated","giant","leaper"]
const actor=id=>lines[id-start][0]
function create(game,take){
 let bitten=false,next=-1,recover=null,last=-1,cycled=0,rank=0
 const pick=key=>{
  const pool=scenes[key]
  const head=take('shelter.'+key,pool.map(scene=>scene[0]))
  return pool.find(scene=>scene[0]===head)
 }
 function reset(){bitten=false;next=last=-1;recover=null;cycled=rank=0}
 function plan(sh,type,outcome,free){
  const t=game.t,held=outcome==='brace',ward=outcome==='ward'
  const lost=!sh.left&&!held&&!ward,van=!!game.campaign?.run?.scene?.convoy
  const thin=!held&&!ward&&sh.left<=Math.max(2,Math.floor(sh.start*.22))
  const severity=lost?4:thin?3:held?1:2
  // Several attackers can arrive on the same frame. Only a worse
  // outcome can cut in, and the loss of the last post always gets through.
  if(held&&!free||t<next&&severity<=rank&&!(lost&&!game.stats.people))return
  if(!lost&&last>=0&&t-last<1.6)return
  let key
  const location=sh.name.toLowerCase()
  if(held)key='brace'
  else if(ward)key='ward'
  else if(van)key='convoy'
  else if(type===8)key='giant'
  else if(lost)key='last'
  else if(thin)key='critical'
  else{
   const i=cycled++%6
   if(i===2&&!bitten&&type!==5&&Math.random()<.28){
    // Leave room for recognition, a single report and an abrupt cutoff.
    bitten=true;last=t;rank=severity;next=t+5.4;recover=null
    return {ids:pick('bite'),key:'bite',sh,age:0,shots:[],bite:true}
   }
   if(i===2)key='inside'
   else if(i===4)key='panic'
   else key=types[type]
  }
  let ids=pick(key)
  // A location call is itself a breach warning, so only use it for an
  // actual, named multi-post breach. Never misidentify the ship or a van.
  if(!lost&&!held&&!ward&&!van&&game.swarm.shelters.length>1&&
     ['alpha','bravo','charlie'].includes(location)&&
     (ids.length===1||thin&&Math.random()<.36)){
   ids=[pick(location)[0],...ids]
  }
  const action=!held&&!ward
  const count=held?0:ward?1:lost||thin||type===3||type===7?4:3
  const shots=[]
  for(let i=0,at=.035+Math.random()*.06;i<count;i++){
   shots.push(at)
   at+=.105+Math.random()*.09+(i===1?.19:0)
  }
  // An involuntary cry can be heard behind the microphone. Never
  // make the same person speak two lines over themselves.
  let shock
  if(action&&key!=='panic'&&(lost||Math.random()<.56)){
   for(let tries=0;tries<6;tries++){
    const id=pick('shock')[0]
    if(!ids.some(v=>actor(v)===actor(id))){shock=id;break}
   }
  }
  last=t;rank=severity;next=t+(held?3.4:lost?3.15:4.7)+Math.random()*.7
  recover=action&&!thin&&!van&&Math.random()<.27?{at:t+5.8+Math.random()*1.7,sh}:null
  return {ids,sh,key,lost,shots,shock,age:0,under:.15+Math.random()*.27,
   struggle:action&&!van,overlap:action?.29+Math.random()*.12:.118}
 }
 function after(){
  if(!recover||game.t<recover.at)return
  const {sh,at}=recover
  if(game.t-at>2||!sh.left||game.swarm.ending||game.route||game.practice){recover=null;return}
  if(game.trigger||game.swarm.mobs.some(m=>!m.gone&&!m.hidden&&!m.inside&&m.goal===sh.index&&
      (m.p.x-sh.pos.x)**2+(m.p.y-sh.pos.y)**2<45*45))return
  recover=null
  return {ids:pick('quiet'),key:'quiet',sh,age:0,shots:[]}
 }
 return {reset,plan,after}
}
G.breachNet={start,lines,scenes,types,create}
})(window.Nightfall ||= {})
